# Custom trucking (`trucking`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-06-custom-trucking.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically (honestly recorded-only); economic result not established.**

Published terms match source: `BASE_RATE_CENTS.trucking = 900`, `PEAK_WEEK.trucking = 31`, `BASE_POOL_CREW_DAYS.trucking = 50`, 2.5x ceiling (2,250c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom trucking" |
| 2 | Recorded-only honesty | Fully functional | recorded-only set; effect `recorded_only`; enabling tool points to the real delivery path (`hire-contractor.ts:618,641,684`) |
| 3 | No field effect | Fully functional | moves no grain; `haul_load`/`schedule_delivery` do the delivery |
| 4 | Capacity windows | Fully functional | peak 31, 3-week spread, 50 crew-days |
| 5 | Booking/lead time | Fully functional | 9-week scan, integer acres, one distance basis per booking |
| 6 | Pricing/reputation | Fully functional | rate curve, 2.5x cap; standing adjusts capacity |
| 7 | CDL/axle rules | Fully functional | remain with the operator and the real delivery path, per the tool description |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | paying for crew-days that move nothing is economically questionable |

## Findings

No material finding; the limitation is explicit at the tool boundary.
Method: [verification.md](verification.md).
