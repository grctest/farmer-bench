# Stage 5 — Conversation boundaries

## Documented contract

`lat.md/providers.md#Session loop` says `spanBucketFor` assigns fixed buckets from the attempt start and `conversationModeFor` reads `per-day` for span 1 and `span:<n>` otherwise.

## What works

- `src/farmbench/providers/conversation.ts#spanBucketFor(startAbsoluteDay, absoluteDay, spanDays)` = `Math.floor((absoluteDay - startAbsoluteDay) / Math.max(1, Math.floor(spanDays)))`.
- `src/farmbench/providers/conversation.ts#conversationModeFor(spanDays)` = `'per-day'` for 1, else `` `span:${span}` ``.
- `src/farmbench/season/attempt.ts` uses both to reset/continue the conversation across days within a span.
- Probe (`/tmp/provider-probe.ts`):
  - `spanBucketFor(0,0,1)=0`, `(0,1,1)=1`, `(0,0,7)=0`, `(0,7,7)=1`, `(0,30,30)=1`
  - `conversationModeFor`: `["per-day","span:7","span:30"]`
- `tests/unit/providers/session-day-loop.test.ts#continues the conversation across days within a session span` exists (not run to completion in this audit due to suite duration).

## Broken or missing

- No defect found in boundary math.

## Fix

- None required.
