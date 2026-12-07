# Custom drilling (`drill`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-09-custom-drilling.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

Published terms match source: `BASE_RATE_CENTS.drill = 2800`, `PEAK_WEEK.drill = 6`, `BASE_POOL_CREW_DAYS.drill = 20`, 2.5x ceiling (7,000c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom drilling" |
| 2 | Immediate use is gated | Fully functional | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` (`hire-contractor.ts:256-285`) |
| 3 | Seed and soil gate stay with the farmer | Fully functional | `plant_field` owns seed availability and soil temperature |
| 4 | Capacity windows | Fully functional | peak week 6, 3-week spread, 20 crew-days (smallest planting pool) |
| 5 | Booking/lead time | Fully functional | 9-week scan; booking id for the later call |
| 6 | Pricing/reputation | Fully functional | 2,800 x share curve, 7,000 cap |
| 7 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 8 | Profit/invariants | Not established | needs a run |

## Findings

No material finding. PL-N1 (booking id validated by `plant_field`) applies equally and was not traced.
Method: [verification.md](verification.md).
