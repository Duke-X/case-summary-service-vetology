import express, { type ErrorRequestHandler } from "express";
import type { DatabaseSync } from "node:sqlite";
import { findCase, listCases } from "./cases.js";
import { stubLlm, type Llm } from "./llm.js";
import { createSummariser, SummaryError } from "./summaries.js";

export function createApp(db: DatabaseSync, llm: Llm = stubLlm) {
  const app = express();
  const summarise = createSummariser(db, llm);
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  // runs before every /cases route: no clinic, no entry
  app.use("/cases", (req, res, next) => {
    const clinicId = req.get("X-Clinic-Id");
    if (!clinicId) {
      res.status(401).json({ error: "X-Clinic-Id header is required" });
      return;
    }
    res.locals.clinicId = clinicId;
    next();
  });

  app.get("/cases", (req, res) => {
    const status = req.query.status;
    if (status !== undefined && status !== "draft" && status !== "final") {
      res.status(400).json({ error: "status must be draft or final" });
      return;
    }

    const page = Number(req.query.page ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > 100000) {
      res.status(400).json({ error: "page must be a whole number from 1" });
      return;
    }

    res.json(listCases(db, res.locals.clinicId, status ?? null, page));
  });

  app.post("/cases/:id/summary", async (req, res) => {
    const id = Number(req.params.id);
    const found = Number.isSafeInteger(id) ? findCase(db, res.locals.clinicId, id) : undefined;

    // same answer for "does not exist" and "belongs to another clinic"
    if (!found) {
      res.status(404).json({ error: "case not found" });
      return;
    }

    try {
      res.json(await summarise(found));
    } catch (error) {
      if (!(error instanceof SummaryError)) throw error;
      console.error(`summary failed: case=${found.id} reason=${error.message}`);
      res.status(502).json({ error: "could not create a summary, please try again" });
    }
  });

  // last safety net: never print error details, which could contain private data
  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = Number(error?.status) || 500;
    console.error(`request failed: status=${status}`);
    res.status(status).json({ error: "request failed" });
  };
  app.use(handleError);

  return app;
}
