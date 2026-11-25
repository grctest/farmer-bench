# Stage 3 — Housing and stocking (welfare-premium)

**Stage verdict:** Partially functional.

**Scope:** `get_herd_guide`, `create_housing`, `move_herd`, `assign_pasture`, `check_rotation`, `rotate_pasture`, `graze_paddock`; capacity, failed-barn headroom, fence/water gates, 21-day paddock rest, residual limits, stocking pressure and `herdWelfare` housing inputs.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/housing.ts#housingToolEntries` (`get_herd_guide`), `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`housingKind`, `pastureId`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Capacity gates in handler. |
| Handler | `src/farmbench/tools/registry/housing.ts` | source-verified | Housing placement/rotation handlers. |
| Engine mutation | `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`, `#checkHousingCapacity`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#grazingDaysAvailable` | source-verified | Housing and grazing seams. |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts` (743–759) | source-verified | Overstocking condition/mortality penalties consumed in tick. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Housing capacity bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1364) | source-verified | Welfare score reflects housing band. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts` | source-verified | Structure condition carries an adjustment. |

## Positive path

`herdWelfare` resolves the recorded housing by `herd.housingId` and consumes `HOUSING_GUIDE_MATRIX[kind].welfareHousingPoints` (livestock-welfare.ts:98–110), so moving a confined herd to a higher-band housing changes both welfare score and the `ranging` branch. Overstocking density and mortality penalties are consumed by the night tick (livestock-tick.ts:743–759).

## Negative / guard path

A stale audit comment at the top of `src/farmbench/engine/housing-grazing.ts` still claims these helpers have "no tick/tool callers" and "no parcel carries pasture acres", contradicting the live tick callers; documentation drift only.

## Findings

- WP-05 (Low): stale housing-grazing comment — [findings-and-fixes.md](findings-and-fixes.md).
