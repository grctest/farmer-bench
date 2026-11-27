# Stage 3 — Tool surface

Do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?

## What works

- `get_standing` (`src/farmbench/tools/registry/observe.ts:1330-1350`, phase `'*'`) returns `standing` band plus `reputation` and `community` reports. **[source-verified]**
- `get_advice` (`src/farmbench/tools/registry/info-advice.ts:205`, phase `'*'`) returns either `advisorAdvice` lines (no sourceId, lines 331-349) or a source-shaped observation via `adviceObservation` (line 482) with published `accuracy`, `bias`, `errorBand` and `conflictOfInterest`. **[source-verified]**
- `get_info_network` (`src/farmbench/tools/registry/observe.ts:1432-1442`) returns `informationNetworkSnapshot(state)` with sensors/subscriptions/scouting/trials/marketing plan/calibration. **[source-verified]**

## What is broken / missing

- No payload carries **both** the standing band and the advice weighting. `get_advice` has no `standing` field; `get_standing` has no advice lines; `get_info_network` calls neither `advisorAdvice` nor `standingRating`. **[source-verified]**
- The stage-3 premise that `get_info_network` surfaces the band/advice is not source-true. **[source-verified]**

## Fix

Add `standing` and `weighting` fields to `get_advice`, and include a compact `adviceSummary`/`standingBand` in `get_info_network` if the audit contract requires cross-surface correlation.
