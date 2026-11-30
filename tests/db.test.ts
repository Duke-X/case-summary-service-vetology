import { describe, expect, it } from "vitest";
import { openDb } from "../src/db.js";
import { seed } from "../src/seed.js";

describe("database", () => {
  it("seeds 20 cases across 2 clinics, even if run twice", () => {
    const db = openDb(":memory:"); // a temporary database in memory
    seed(db);
    seed(db);

    const row = db
      .prepare("SELECT COUNT(*) AS cases, COUNT(DISTINCT clinic_id) AS clinics FROM cases")
      .get();

    expect(row).toMatchObject({ cases: 20, clinics: 2 });
    db.close();
  });
});