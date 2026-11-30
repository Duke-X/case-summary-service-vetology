import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { openDb } from "../src/db.js";
import { seed } from "../src/seed.js";

const db = openDb(":memory:");
seed(db);
const app = createApp(db);

// small helper: request a URL as a given clinic
const getAs = (clinic: string, url: string) => request(app).get(url).set("X-Clinic-Id", clinic);

const idsOf = (body: { cases: { id: number }[] }) => body.cases.map((c) => c.id);

describe("clinic separation", () => {
  it("rejects a request with no clinic", async () => {
    const res = await request(app).get("/cases");
    expect(res.status).toBe(401);
  });

  it("shows a clinic only its own cases", async () => {
    // seeded ids 13 to 20 belong to clinic-b
    const res = await getAs("clinic-b", "/cases");
    expect(res.body.total).toBe(8);
    expect(idsOf(res.body)).toEqual([20, 19, 18, 17, 16, 15, 14, 13]);
  });

  it("ignores attempts to ask for another clinic", async () => {
    const res = await getAs("clinic-b", "/cases?clinic_id=clinic-a");
    expect(res.body.total).toBe(8);
  });

  it("gives an unknown clinic nothing", async () => {
    const res = await getAs("' OR 1=1 --", "/cases");
    expect(res.body.cases).toEqual([]);
  });
});

describe("GET /cases", () => {
  it("returns 10 per page, newest first", async () => {
    const first = await getAs("clinic-a", "/cases");
    const second = await getAs("clinic-a", "/cases?page=2");
    expect(idsOf(first.body)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
    expect(idsOf(second.body)).toEqual([2, 1]);
  });

  it("filters by status", async () => {
    const res = await getAs("clinic-a", "/cases?status=draft");
    expect(idsOf(res.body)).toEqual([11, 8, 5, 2]);
  });

  it("does not send owner details", async () => {
    const res = await getAs("clinic-a", "/cases");
    expect(res.body.cases[0]).not.toHaveProperty("ownerName");
    expect(res.body.cases[0]).not.toHaveProperty("ownerPhone");
  });

  it("rejects a bad status or page", async () => {
    expect((await getAs("clinic-a", "/cases?status=done")).status).toBe(400);
    expect((await getAs("clinic-a", "/cases?page=0")).status).toBe(400);
  });
});