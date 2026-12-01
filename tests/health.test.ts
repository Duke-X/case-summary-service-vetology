import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { openDb } from "../src/db.js";

const db = openDb(":memory:");

describe("GET /health", () => {                                  //describe names one single group under which there can be multiple tests
    it("returns ok", async () => {                               //it is 1 test
        const res = await request(createApp(db)).get("/health");  
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ ok : true });
    });
});