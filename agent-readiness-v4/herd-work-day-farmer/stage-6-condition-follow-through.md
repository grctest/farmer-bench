# Stage 6 — Condition follow-through (v4)

**Works.** `bcsTrend` is exposed by `get_herd_status` from `herd.conditionScoreHistory` (`tools/registry/foundation.ts:271`), `get_welfare_report` surfaces the trend, and feed-hazard/condition drift logic is wired in the herd systems (`engine/livestock-depth.ts`, `engine/livestock-reserves.ts`).

**Still broken (HW-14).** Weigh does not refresh the history (`engine/herd-work.ts:188-200`); only `track_condition` seeds it (`tools/registry/animal-care.ts:586-588`), and the Night append path remains in `livestock-tick.ts`. **Fix:** call `nextBcsHistory` at weigh. Source-verified, runtime not re-probed.
