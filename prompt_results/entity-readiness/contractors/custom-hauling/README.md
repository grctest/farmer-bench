# Custom hauling (`hauling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-03-custom-hauling.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically (honestly recorded-only); economic result not established.**

Published terms match source: `BASE_RATE_CENTS.hauling = 700`, `PEAK_WEEK.hauling = 31`, `BASE_POOL_CREW_DAYS.hauling = 60`, 2.5x ceiling (1,750c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + label "Custom grain haul" |
| 2 | Recorded-only honesty | Fully functional | `RECORDED_ONLY_CONTRACTOR_SERVICES` contains hauling; effect `recorded_only`, `nextEnablingTool: 'haul_load'` (`hire-contractor.ts:618,641,684`) |
| 3 | No field effect | Fully functional | moves no grain; the elevator path is `haul_load`/`schedule_delivery` |
| 4 | Capacity windows | Fully functional | peak 31, 3-week spread, 60 crew-days |
| 5 | Booking/lead time | Fully functional | 9-week scan, integer acres, ceil(acres/10) crew-days |
| 6 | Pricing/reputation | Fully functional | rate curve, 2.5x cap; standing adjusts capacity |
| 7 | Distinction from elevator haul | Fully functional | recorded-only booking vs `haul_load` which requires a same-day delivery booking and settles market price |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Settlement/NAV | Fully functional | one locked cost posting |
| 10 | Profit/invariants | Not established | paying for crew-days that move nothing is economically questionable |

## Findings

No material finding: the tool description states the limitation explicitly and points at `haul_load`. Note that a rational agent should never buy this service for grain movement, since it moves none - the economics of the service ("recorded only" at a real cost) are the open question for a seeded run.
Method: [verification.md](verification.md).
