import { describe, expect, it } from "vitest";
import { parseReply } from "../src/reply.js";

describe("parseReply", () => {
  it("accepts the correct shape", () => {
    expect(parseReply('{"summary":"All good.","followUpRecommended":false}')).toEqual({
      summary: "All good.",
      followUpRecommended: false,
    });
  });

  it.each([
    ["plain text", "All good."],
    ["a missing field", '{"summary":"All good."}'],
    ["a wrong type", '{"summary":"All good.","followUpRecommended":"no"}'],
    ["an empty summary", '{"summary":"  ","followUpRecommended":false}'],
    ["an extra field", '{"summary":"Hi","followUpRecommended":false,"phone":"1"}'],
    ["a list", "[]"],
    ["null", "null"],
  ])("rejects %s", (_label, text) => {
    expect(parseReply(text)).toBeNull();
  });
});
