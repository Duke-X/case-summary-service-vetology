# Case Summary Service

A small service for a veterinary clinic. It lists a clinic's cases and turns radiology findings into a plain-language summary for the pet owner.

**Demo video:** [Watch the screen recording](https://drive.google.com/file/d/1HE4UJcK4nIokUXUM2FMFdy9EM6pDgh9U/view?usp=sharing)

Built with TypeScript, Node.js, Express, SQLite (`node:sqlite`), React, Vite and Vitest.

## Requirements

Node.js 22.13 or newer. On some versions Node prints an `ExperimentalWarning` for SQLite; this is expected.

## Run the tests

```
npm ci
npm test
npm run typecheck
```

## Run the service and the page

```
npm ci
npm run db:setup    # creates data.db, runs migrations, seeds 20 fictional cases
npm run dev         # API on http://localhost:3000
```

In a second terminal:

```
npm run web         # page on http://localhost:5173
```

To start again with an empty set of summaries, stop the API, delete `data.db` and run `npm run db:setup`.

No API key is needed. The model is a stub (`src/llm.ts`) behind the `Llm` interface, so a real provider can replace it.

## API

Every `/cases` request needs an `X-Clinic-Id` header (`clinic-a` or `clinic-b`). In PowerShell use `curl.exe`.

```
curl -H "X-Clinic-Id: clinic-a" "http://localhost:3000/cases?status=final&page=1"
curl -X POST -H "X-Clinic-Id: clinic-a" http://localhost:3000/cases/9/summary
```

| Request | Result |
|---|---|
| `GET /cases?status=draft\|final&page=n` | The clinic's cases, 10 per page, newest first |
| `POST /cases/:id/summary` | `{"summary": string, "followUpRecommended": boolean}` |

Errors: `400` bad input, `401` no clinic header, `404` unknown case or another clinic's case, `502` model failed or its reply was rejected.

To see the recorded model calls (latency and token counts):

```
node -e "const {DatabaseSync}=require('node:sqlite'); console.table(new DatabaseSync('data.db').prepare('SELECT * FROM model_calls').all())"
```

Token counts from the stub are estimates (about 4 characters per token).

## Safety

- Owner name and phone columns are never sent to the model. Mentions of them inside the findings are redacted first (`src/redact.ts`).
- Instructions and findings are sent separately, and the model is told to treat findings as data. Cases 9 and 17 contain injection text.
- A reply must be exactly the two expected fields (`src/reply.ts`). A reply containing the owner's name or a phone number is rejected.
- Logs contain only a case number or status code and a fixed reason.
- Case queries filter by clinic.

## Use of an AI assistant

I used Claude (Anthropic). Claude wrote the source code, tests, migrations, seed data and the first drafts of this README, `DESIGN.md` and `CLAUDE.md`. I set up the project on my machine, added the files, ran the tests and the application, and made the commits. The instructions given to the assistant are in `CLAUDE.md`.

## What I would do next

- Add real login. The `X-Clinic-Id` header is currently trusted, so anyone can claim to be any clinic.
- Connect a real model provider, with a timeout and real token counts.
- Add a review and approval step before owners see a summary (see `DESIGN.md`).
- Improve redaction: it can miss nicknames, misspellings and other people's names, and can hide long numbers such as dates.
- Check summaries for medical accuracy. A real model could still be influenced by injected text. The stub is keyword-based and can miss findings or the need for follow-up.
- Regenerate a summary when findings change.
- Prevent duplicate model calls across several server instances (the current guard is in memory).
- Add tests for the React page.
