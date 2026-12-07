# Custom baling (`baling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-05-custom-baling.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically (honestly recorded-only); economic result not established.**

Published terms match source: `BASE_RATE_CENTS.baling = 1400`, `PEAK_WEEK.baling = 24`, `BASE_POOL_CREW_DAYS.baling = 30`, 2.5x ceiling (3,500c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom baling" |
| 2 | Recorded-only honesty | Fully functional | `RECORDED_ONLY_CONTRACTOR_SERVICES`; `nextEnablingTool` maps baling to `bale_straw` (`hire-contractor.ts:618,684,778`) |
| 3 | No field effect | Fully functional | the hire books crew-days and debits one locked cost; hay curing/wet-baling quality risk stays with the farmer |
| 4 | Capacity windows | Fully functional | peak 24, 3-week spread, 30 crew-days |
| 5 | Booking/lead time | Fully functional | 9-week scan, integer acres |
| 6 | Pricing/reputation | Fully functional | rate curve, 2.5x cap |
| 7 | Quality risk remains | Fully functional | curing/moisture handled by the forage system, not the hire |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | paying for crew-days that move nothing is economically questionable |

## Findings

No material finding; the recorded-only limitation is stated in the tool description and points at `bale_straw`.
Method: [verification.md](verification.md).
