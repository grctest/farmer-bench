# Stage 2 — What it actually does versus what it only records

Evidence class for this stage: **source-verified** only.

## Verdict

**Partially functional.** The design is an enabling-tool service and the rejection is correct: an immediate `plant` hire never creates a stand, is refused with `ENABLING_TOOL_REQUIRED`, and names `plant_field`. The booked path does defer an unenabled booking rather than charge it. **But the enabling `plant_field` still requires an owned, delivered, serviceable planter and an operator**, so the prompt's planter-less persona cannot complete its hire at all (F-01, Critical).

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Hire alone creates no stand | `hire_contractor` `plant` branch only appends a `contractor_booking` scheduled item (`hire-contractor.ts:744-810`); no field write | source-verified |
| Immediate use rejected | `!bookOnly && startDayRaw === undefined` for `plant`/`drill` returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` (`hire-contractor.ts:283-310`) | source-verified |
| Refusal observation names the tool | `withContractorRefusalNotice` attaches a notice with `enablingTool` (`hire-contractor.ts:78-103`); `ENABLING_TOOL_REQUIRED` is not in `NOTICE_TOOL_BY_CODE` but is passed by the notice itself and resolved by `noticeEnablingTool` | source-verified |
| Booking is not charged before enablement | Night settlement looks for a completed `plant_crop` order with `effectData.bookingId === item.id` on the booked field; when absent it calls `deferAwaitingEnablement` (no charge), up to 3 deferrals (`coop-system.ts:1032-1046`, `1164-1204`, `1504-1511`) | source-verified |
| `plant_field` consumes the booking | `contractorBookingForPlanting` validates booking existence, service (`plant`/`drill`), field, window (`BOOKING_WINDOW_CLOSED`), written crop/seed-lot/seed-units terms (`BOOKING_TERM_MISMATCH`) and reuse (`BOOKING_ALREADY_USED`); result is stamped onto `effectData.bookingId` (`registry-work-order-planting.ts:256-343`, `1480-1484`) | source-verified |
| `plant_field` consumes seed | `requireSeedInventoryForPlantOrder` refuses shortage with `INSUFFICIENT_INVENTORY` + `enablingTool: 'order_input'`; the scheduler consumes the seed once at first bind (`input-market.ts:1420-1487`; `scheduler/index.ts:1464-1505`) | source-verified |
| `plant_field` establishes the stand | completion path `applyCropWorkOrderCompletion` → `applyPlantCompletion` writes `cropStand` with seed quality, population, planting fitness and frost risk (`crop-completion.ts:788-...`) | source-verified |
| Soil-temperature gate lives in the enabling action | `plantingSeedbedAssessment` produces a warning below `coldGateC` and refuses `COLD_SEEDBED_ZERO_YIELD` when predicted quality reaches 0 (`registry-work-order-planting.ts:206-231`, `1484-1516`) | source-verified |
| Paid hire with no possible enablement | Night will defer 3 times then forfeit 25% + −3 standing rather than charge the full locked cost; the booking remains recoverable (but cannot succeed without a planter — F-01) | source-verified |

## The enabling gap (F-01)

The booking does **not** satisfy the planting machine/operator requirement:

1. `plant_field` → `createPlantingWorkOrder` → `maybeActivateCropWorkOrder(..., { requireRunnable: true })` (`registry-work-order-planting.ts:1715-1718`).
2. `activateCropWorkOrderCore` calls `bindRunnableCropWorkOrder` (`registry-work-orders.ts:2861-2877`), which only considers the **owned** fleet filtered from `state.machinery.machines` (`registry-work-order-zones.ts:284-400`) and callers' operators from `state.labour`/`W-owner` (`:300-305`).
3. `activateOperationWorkOrder` looks the machine up in `state.machinery.machines` and returns `UNKNOWN_ID` for the sentinel `'CONTRACTOR'` (`registry-work-order-activation.ts:238-244`). Nothing in the plant path maps a booking id to a contractor machine/operator.
4. With no owned machine, `bindRunnableCropWorkOrder` returns `NO_CAPABLE_EQUIPMENT` (`registry-work-order-zones.ts:508-528`). With a busy fleet it returns `QUEUED`, but the scheduler still needs an owned machine/operator to dispatch (`scheduler/index.ts`).
5. Night `contractorBookingFieldEffect` explicitly refuses to synthesize a stand for `plant`/`drill` — it relies on the bound `plant_field` order (`coop-system.ts:1085-1094`).

Consequence: booking a `plant` window on a farm with no planter (the prompt persona) leads to a 25% forfeit and −3 standing. This is the single most important gap in the entity.

## Observations and recovery

- Observation exposes a booking row with `enablingTool: 'plant_field'` and an alert `contractor:plant:<id>` naming `plant_field` and the cancellation option (`observe-views.ts:8117-8122`; `observe-alerts.ts:3306-3344`).
- `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT` maps to `plant_field` in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:5570`).
- Recovery exists on both sides: `plant_field` re-attempt, or `cancel_contractor_booking` (25%).
