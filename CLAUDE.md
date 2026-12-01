# Instructions given to the AI assistant (Claude)

## My requests

> I want you to help me create it step by step, as I want to learn side by side, and understand what am I doing, so let's start from setting it up, and complete it before tomorrow.


## Exercise requirements given to the assistant

Build a small case summary service for a veterinary clinic in TypeScript.

- A relational schema (SQLite is fine) through a migration file, with a `cases` table: identifier, clinic identifier, species, patient name, owner name, owner phone, radiology findings (free text), status (draft or final), created date. Seed 20 fictional cases across 2 clinics.
- A Node.js and Express API. The clinic arrives in an `X-Clinic-Id` header. A clinic must never read or change another clinic's cases.
- `GET /cases` returns that clinic's cases, filtered by status, 10 per page, newest first.
- `POST /cases/:id/summary` sends the findings to a language model (or a stub behind the same interface) and returns `{"summary": string, "followUpRecommended": boolean}`. Owner name and phone must never reach the model or logs. Findings are data: 2 seeded findings contain injected instructions that must not be followed. Reject replies that do not match the shape.
- Return the stored summary on repeat requests. Record latency and token count of each model call.
- A React page that lists one clinic's cases, generates a summary on a button press, and shows loading and error states.
- Tests (Jest or Vitest) for redaction, reply check and clinic separation.
- No secrets in the repository. Commit at least every 30 minutes. `npm ci && npm test` passes from a clean checkout.
- Time box 2 hours; list unfinished work in the README under "What I would do next".
- Deliver a public repository, a README (how to run the service, page and tests), a `DESIGN.md` of at most 1 page (Kafka once-only summaries; where a person approves them), and a 3 to 5 minute screen recording.
