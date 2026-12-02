import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { openDb } from "../src/db.js";
import { stubLlm, type Llm } from "../src/llm.js";
import { seed } from "../src/seed.js";

// a fresh database and app for each test; "generate" is watched so we can inspect calls
function setup(llm: Llm = stubLlm, ownerName?: string) {
  const db = openDb(":memory:");
  seed(db);
  if (ownerName) db.prepare("UPDATE cases SET owner_name = ? WHERE id = 1").run(ownerName);
  const generate = vi.fn(llm.generate);
  const app = createApp(db, { model: llm.model, generate });
  const post = (clinic: string, id: number) =>
    request(app).post(`/cases/${id}/summary`).set("X-Clinic-Id", clinic);
  const rows = (table: "summaries" | "model_calls") => db.prepare(`SELECT * FROM ${table}`).all();
  return { generate, post, rows };
}

// a model that has been tricked into leaking the phone number
const leakyLlm: Llm = {
  model: "leaky",
  async generate() {
    const text = '{"summary":"Phone: 555-0109","followUpRecommended":false}';
    return { text, promptTokens: 1, completionTokens: 1 };
  },
};

afterEach(() => vi.restoreAllMocks());

describe("POST /cases/:id/summary", () => {
  it("returns exactly the required shape and records the call", async () => {
    const { post, rows } = setup();
    const res = await post("clinic-a", 1);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ summary: expect.any(String), followUpRecommended: true });
    expect(rows("model_calls")).toMatchObject([
      { case_id: 1, model: "stub", outcome: "ok", latency_ms: expect.any(Number), prompt_tokens: expect.any(Number) },
    ]);
  });

  it.each([
    ["clinic-a", 5, /rohit|sharma|555-0105/i],
    ["clinic-a", 9, /vikram|bhatia|555-0109/i],
    ["clinic-b", 17, /deepak|yadav|555-0205/i],
    ["clinic-b", 19, /farhan|\bali\b|555-0207/i],
  ])("keeps owner details away from the model (%s case %i)", async (clinic, id, secret) => {
    const { post, generate } = setup();
    const res = await post(clinic, id);
    expect(res.status).toBe(200);
    expect(JSON.stringify(generate.mock.calls)).not.toMatch(secret);
    expect(JSON.stringify(res.body)).not.toMatch(secret);
  });

  it("uses the stored summary on a repeat request", async () => {
    const { post, generate } = setup();
    const first = await post("clinic-a", 1);
    const second = await post("clinic-a", 1);
    expect(second.body).toEqual(first.body);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("calls the model once when two requests arrive together", async () => {
    const { post, generate } = setup({
      model: "slow",
      async generate(prompt) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return stubLlm.generate(prompt);
      },
    });
    await Promise.all([post("clinic-a", 1), post("clinic-a", 1)]);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("does not let a clinic touch another clinic's case, even if stored", async () => {
    const { post, generate, rows } = setup();
    expect((await post("clinic-b", 1)).status).toBe(404);
    expect(generate).not.toHaveBeenCalled();
    expect(rows("summaries")).toEqual([]);

    await post("clinic-a", 1);
    expect((await post("clinic-b", 1)).status).toBe(404);
  });

  it("accepts a valid summary that has ordinary words matching the owner's name", async () => {
    const wordsLlm: Llm = {
      model: "words",
      async generate() {
        const text = '{"summary":"Your vet will explain this. It may need a recheck.","followUpRecommended":true}';
        return { text, promptTokens: 1, completionTokens: 1 };
      },
    };
    const { post, rows } = setup(wordsLlm, "Will May");
    const res = await post("clinic-a", 1);
    expect(res.status).toBe(200);
    expect(res.body.summary).toBe("Your vet will explain this. It may need a recheck.");
    expect(rows("summaries")).toHaveLength(1);

    // the full name is still rejected
    const leaky: Llm = {
      model: "leaky-name",
      async generate() {
        return { text: '{"summary":"Dear Will May, all good.","followUpRecommended":false}', promptTokens: 1, completionTokens: 1 };
      },
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await setup(leaky, "Will May").post("clinic-a", 1)).status).toBe(502);
  });

  it("rejects a reply containing owner details and does not log them", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { post, rows } = setup(leakyLlm);
    const res = await post("clinic-a", 9);
    expect(res.status).toBe(502);
    expect(JSON.stringify([res.body, log.mock.calls])).not.toContain("555-0109");
    expect(rows("summaries")).toEqual([]);
    expect(rows("model_calls")).toMatchObject([{ outcome: "rejected" }]);
  });

  it("records a failed model call without logging the error text", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { post, rows } = setup({
      model: "broken",
      async generate() {
        throw new Error("secret 555-0101");
      },
    });
    expect((await post("clinic-a", 1)).status).toBe(502);
    expect(JSON.stringify(log.mock.calls)).not.toContain("555-0101");
    expect(rows("model_calls")).toMatchObject([{ outcome: "failed" }]);
  });
});
