# Custom planting (`plant`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-08-custom-planting.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Published terms match source: `BASE_RATE_CENTS.plant = 3200`, `PEAK_WEEK.plant = 6`, `BASE_POOL_CREW_DAYS.plant = 30`, 2.5x ceiling (8,000c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom planting" |
| 2 | Immediate use is gated | Fully functional | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` (`hire-contractor.ts:256-285`) |
| 3 | Seed and soil gate stay with the farmer | Fully functional | `plant_field` owns seed availability and the soil-temperature gate |
| 4 | Capacity windows | Fully functional | peak week 6, 3-week spread, 30 crew-days |
| 5 | Booking/lead time | Fully functional | 9-week scan; booking id returned for the later `plant_field` call |
| 6 | Pricing/reputation | Fully functional | 3,200 x share curve, 8,000 cap |
| 7 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 8 | Profit/invariants | Not established | needs a run |

## Findings

No material finding. Low note PL-N1: the booking id must actually be validated by `plant_field` for the hire to be more than a capacity receipt; that hand-off was not traced this session.
Method: [verification.md](verification.md).
