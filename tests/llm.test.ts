import { describe, expect, it } from "vitest";
import { stubLlm } from "../src/llm.js";

async function followUp(findings: string) {
  const reply = await stubLlm.generate({ system: "", data: JSON.stringify({ species: "Dog", findings }) });
  return JSON.parse(reply.text).followUpRecommended;
}

describe("stub model follow-up flag", () => {
  it("is false when the findings say no follow-up is needed, and true when it is advised", async () => {
    expect(await followUp("Hips: mild change. No recheck required.")).toBe(false);
    expect(await followUp("Hips: mild change. No further imaging needed.")).toBe(false);
    expect(await followUp("Lungs clear, no repeat radiographs necessary.")).toBe(false);

    expect(await followUp("Thorax: small nodule. Repeat radiographs in 6 weeks.")).toBe(true);
    expect(await followUp("Mild cardiomegaly, recommend echocardiogram, no other findings.")).toBe(true);
    expect(await followUp("No fractures. Recheck in 4 weeks.")).toBe(true);
  });
});
