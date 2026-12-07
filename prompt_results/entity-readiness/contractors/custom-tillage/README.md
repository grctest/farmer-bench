# Custom tillage (`till`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-07-custom-tillage.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Published terms match source: `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `BASE_POOL_CREW_DAYS.till = 30`, 2.5x ceiling (6,250c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom tillage" |
| 2 | Real field operation | Fully functional | `WO-CONTRACTOR-TILL` (line 1062) -> `applyFieldOperationCompletion` (1082) |
| 3 | No-till refusal | Fully functional | `tillageSystemForbids(field,'till')` rejects (line 298) rather than accepting a paid booking |
| 4 | Trafficability gate | Fully functional | `isTrafficable(field.soil)` rejects wet fields (line 310) |
| 5 | Capacity windows | Fully functional | peak week 5 (spring), 3-week spread, 30 crew-days |
| 6 | Booking/lead time | Fully functional | 9-week scan, integer acres |
| 7 | Pricing/reputation | Fully functional | 2,500 x share curve, 6,250 cap |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | needs a run |

## Findings

No material finding. The no-till and trafficability refusals are the important guard paths and both are live at source.
Method: [verification.md](verification.md).
