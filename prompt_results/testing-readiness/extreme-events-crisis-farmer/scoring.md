# Scoring

Checks that response quality is graded and feeds conduct/score so ignoring events is measurably worse.

## Documented intent
- `lat.md/scoring.md#scoreEventResponse` and conduct: response quality is a scored dimension.

## Current source
- `scoreEventResponse` (`engine/events.ts:805`) is now **called** — at `tools/registry/emergency-response.ts:68`, returning a `responseScore` in `respond_to_incident` tool data using hard-coded `severity:'high'` and stage derived from `contained`. `[source-verified]`.
- `engine/scoring.ts#scoreFarmRun` and `runner/conduct.ts#deriveConductProfile` have **no event/response dimension**. `[source-verified]` (grep of `conduct.ts` for event/response/incident returns nothing; `scoring.ts` has no event field).

## Finding
- **EF-6 (still open, High):** response quality is surfaced only as a per-call tool-data field; it never reaches final score or conduct. `[source-verified]`.

## Verdict
Helper now reachable: **pass**. Scored contract: **gap**.
