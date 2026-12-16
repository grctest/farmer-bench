# Stage 7 - Dedup

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `stableNoticeId` derives an id from the event key alone, so a replayed event maps to the same id and `assertNoticeStableIdReemission` can reject a suffixed twin
  (`src/farmbench/core/ids.ts`; `src/farmbench/engine/state/invariants-notice-dedup.ts`).
- `noticeDedupReport` groups ids by event key and flags suffixed twins
  (`lat.md/compliance-trade.md#Records and logbooks`).
- `uniqueNoticeId` only suffixes when the base already exists, so distinct events with distinct bases never collide (ids.ts).

## What is broken or missing

- `uniqueNoticeId` deliberately creates `-2`, `-3` twins for repeated bases within one tick (for example several `WORK_ORDER_COMPLETE` notices) - these are *distinct events with the same base*, not duplicates, but a reader cannot tell them apart from accidental twins without the dedup report.
- The dedup report runs only under `FARMBENCH_VALIDATE_SUMMARY`, so default runs neither detect nor report twin ids.
- The observation list is not de-duplicated by id before the cap (ids are unique by invariant, so this is safe) but the merged cold-exposure notices are appended without a global uniqueness check beyond the invariant.

## Fix

- Always run the dedup report in the summary tier and publish its count; include the event key in each notice row so a suffixed twin is explainable.
