# Design

These are proposals. Neither is built in this repository.

## 1. Using Apache Kafka to summarize each finalized case once

Flow: radiology service → topic `case.finalized` → summary worker → database.

- **Publish.** The radiology service marks the case final and writes an "outbox" row in one database transaction. A relay publishes that row, so an event is not lost if the service crashes. The message key is the case id. The message holds only `caseId`, `clinicId` and `findingsVersion`, with no owner details. The worker fetches the findings from the radiology service.
- **Consume.** Workers share one consumer group. Auto-commit is off, and the offset is committed only after the result is saved. Delivery is therefore "at least once", so duplicates are expected.
- **Summarize once.** A `summary_jobs` table has a unique key on `(case_id, findings_version)`. Before calling the model, a worker claims the job by inserting a row with status `running` and an expiry time.
  - Insert succeeds: call the model, then save the summary and mark the job `done` in one transaction.
  - Job already `done`: skip the call and commit the offset.
  - Job `running` and not expired: wait and check again.
  - Job expired or failed: one worker takes it over with a conditional update.
- **Limit.** Kafka's exactly-once features do not cover a call to an outside model. If a worker crashes after the model replies but before saving, the model may be called again, although only one summary is stored. If the provider supports idempotency keys, send `caseId:findingsVersion`.
- **Failures.** Retry with increasing delays. After a few attempts, move the message to a dead-letter topic, alert someone and continue with other cases.

## 2. Where a person reviews and approves a summary

Between generation and any delivery to the pet owner.

- A new summary is saved as `pending_review`.
- In the clinic application, a review queue shows the original findings beside the summary and the follow-up flag. A veterinarian or radiologist can edit, approve or reject it.
- Only `approved` summaries can be emailed or shown in an owner portal. The API enforces this, not just the page.
- Record who approved it and when, and keep both the model's text and the edited text.
- If the findings change, the approval no longer applies and the new version returns to the queue.
