import express from "express";
import type { DatabaseSync } from "node:sqlite";
import { listCases } from "./cases.js";

export function createApp(db: DatabaseSync) {
  const app = express();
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

  return app;
}