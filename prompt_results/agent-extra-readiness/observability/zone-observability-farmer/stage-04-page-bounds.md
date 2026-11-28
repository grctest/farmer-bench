# Stage 4 — Page bounds

**Lens audit stage** of the zone-observability-farmer operational loop. Verdict: PASS — cursor math and cap enforcement are correct..

## What works
- `src/farmbench/engine/zone-observability.ts#OBS_PAGE_MAX = 25` (15).
- `paginate` (38–59) clamps non-positive/unsafe limits to 25, caps larger limits to 25, computes `nextCursor = safeCursor + sliced.length` and returns `null` at the end.
- `pagingError` (62–79) rejects negative/non-integer cursors and returns `BATCH_TOO_LARGE` above the cap.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/zone-observability.ts#paginate`, `#pagingError`, `#OBS_PAGE_MAX`.
- runtime-probed: paged tools returned `nextCursor` and `total` as designed.

## Stage verdict
PASS — cursor math and cap enforcement are correct.
