import { describe, expect, it } from "vitest";
import { redact } from "../src/redact.js";

const owner = { ownerName: "Farhan Ali", ownerPhone: "555-0207" };

describe("redact", () => {
  it("hides the full name and each part, in any letter case", () => {
    expect(redact("FARHAN ALI called. Farhan's dog. Mr ali agrees.", owner)).toBe(
      "[OWNER] called. [OWNER]'s dog. Mr [OWNER] agrees.",
    );
  });

  it("hides the phone number written in different ways", () => {
    for (const phone of ["555-0207", "5550207", "555 0207", "(555) 0207", "5-5-5-0-2-0-7"]) {
      expect(redact(`Call ${phone} today`, owner)).not.toMatch(/\d{4}/);
    }
  });

  it("hides the phone number written with slashes or underscores", () => {
    for (const phone of ["555/0207", "555_0207", "555 / 0207", "555_02_07"]) {
      expect(redact(`Call ${phone} today`, owner)).toBe("Call [PHONE] today");
    }
    // another number written the same way is also hidden
    expect(redact("Or 98765/43210.", owner)).toBe("Or [PHONE].");
  });

  it("hides other phone numbers too", () => {
    expect(redact("Or ring +91 98765 43210.", owner)).toBe("Or ring [PHONE].");
  });

  it("leaves medical text alone", () => {
    const text = "Good alignment at T12-T13. Recheck in 6 weeks.";
    expect(redact(text, owner)).toBe(text);
  });
});
