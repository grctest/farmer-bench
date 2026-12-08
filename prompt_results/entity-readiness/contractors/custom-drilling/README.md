# Custom drilling (`drill`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-09-custom-drilling.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon. Runtime not re-probed in the enhancement pass; the fixed setup for any future probe is seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

Original verdict -> enhanced verdict:
**Fully functional technically; economic result not established** -> **Fully functional technically; economic result not established** (unchanged; claims corrected, no finding outstanding).

**Enhancement pass:** 0 confirmed / 1 corrected / 0 invalidated / 0 new findings. Material claim corrections: the booking scan is an **8-week** horizon (`currentWeek + 7`), not 9 weeks; the enabling rejection is at `hire-contractor.ts:254-276`, and the `ENABLING_TOOL_REQUIRED` envelope at `260-275`.

Published terms match source: `BASE_RATE_CENTS.drill = 2800`, `PEAK_WEEK.drill = 6`, `BASE_POOL_CREW_DAYS.drill = 20`, 2.5x ceiling (7,000c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts:60-102`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom drilling" (`contractor-capacity.ts:32-57`); 8-week market in `get_machinery_status`/`get_contractor_market` |
| 2 | Immediate use is gated | Fully functional | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` (`hire-contractor.ts:254-276` - corrected range) |
| 3 | Seed and soil gate stay with the farmer | Fully functional | `plant_field` owns seed availability (`requireSeedInventoryForPlantOrder`, `registry-work-order-planting.ts:1515-1518`) and the soil-temperature/frost gates (`1333-1372`, `1443-1467`) |
| 4 | Capacity windows | Fully functional | peak week 6, 3-week spread, 20 crew-days (smallest of the two planting pools; tiling is 12 overall) |
| 5 | Booking/lead time | Fully functional | **8-week scan** (corrected from 9); booking id returned for the later call (`hire-contractor.ts:605-697`) |
| 6 | Pricing/reputation | Fully functional | 2,800 x share curve, 7,000 cap (`commercial-helpers.ts:16-29`) |
| 7 | Cancellation/failure | Fully functional | 25% penalty, -3 standing (`machinery.ts:1952-2003`; `coop-system.ts:578-636`) |
| 8 | Profit/invariants | Not established | needs a run |

## Findings

No material finding. PL-N1 (booking id validated by `plant_field`) applies equally and was not traced.

- **PL-N1 (Low) - Corrected.** Original: "the booking id must actually be validated by `plant_field` for the hire to be more than a capacity receipt; that hand-off was not traced this session."
  Re-verified (source-verified): the hand-off is now traced and validated. `createPlantingWorkOrder` calls `contractorBookingForPlanting` (`registry-work-order-planting.ts:685-692`), which checks the id names a `contractor_booking` for `drill`/`plant`, that the booking's field matches, that the order is not reused, that today is inside the booked window, and that crop/seed-lot/seed-unit terms match the written spec (`196-284`). The id is persisted on the plant effect (`1329-1331`) and Night matches that exact order (`coop-system.ts:788-799`). No defect; the note is closed.

Shared note: the capacity-model hint issue recorded as the canonical NEW-02 in `custom-combine-harvest` applies to this service too (published availability can exceed bookable capacity at standing > 50); it is not duplicated here.

Method: [verification.md](verification.md).

## Enhancement pass summary

| ID | Disposition | Summary |
|---|---|---|
| PL-N1 | Corrected | Hand-off traced and validated at `registry-work-order-planting.ts:196-284` (called at `685`), matched by Night at `coop-system.ts:788-799`. |
| Claim: 9-week scan | Corrected | Actual horizon is 8 weeks (`hire-contractor.ts:493`, `contractor-capacity.ts:415-417`). |
| Claim: rejection line range | Corrected | `hire-contractor.ts:254-276` (envelope `260-275`), not `256-285`. |
| Verdict | Unchanged | Fully functional technically; economic result not established. |
