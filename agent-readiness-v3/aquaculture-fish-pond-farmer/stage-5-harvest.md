# Stage 5 — Harvest

## Intended behavior

`lat.md/scheduler.md#Work orders` says work orders are the single mutation path for field and livestock operations, with capacity, qualification, and resume conditions; `lat.md/tool-domains.md#Work-order tools` expects a result that names `workOrderId` and `enablingTool` when work still needs scheduling. `lat.md/livestock-systems.md#Routine procedures` frames harvest as one step of the bounded pond cycle. v1/v2 reported a synchronous conversion with no work order, no labor, and duplicate lot ids.

## What works now

- A work-order gate exists. `harvestFishPond(state, pondId, clock, workOrderId)` (`src/farmbench/engine/animal-enterprises.ts:507-608`) refuses an unknown pond (`UNKNOWN_ID`, `:515`), an unstocked pond (`POND_NOT_STOCKED`, `:516-522`), and a missing or invalid order with `WORK_ORDER_REQUIRED` / `INVALID_WORK_ORDER`, both carrying `enablingTool: 'start_fish_harvest_work_order'` (`:523-541`).
- The `harvest_fish_pond` wrapper auto-books the order when the caller omits `workOrderId`: `createFishHarvestWorkOrder` (`src/farmbench/engine/animal-enterprises.ts:221-263`) creates a `harvest` order on the pond's field with `uniqueNoticeId` (`:236-239`) and returns `workOrderId`; the wrapper forwards it (`src/farmbench/tools/registry/crop-animal-expansion.ts:422-445`). Probe: harvest at day 125 produced `workOrderId: 'WO-FISH-POND-0-1-0-125'` and the order was in state with status `complete`.
- Maturity is checked through `fishPondStatus(pond, clock).harvestReady` (`src/farmbench/engine/animal-enterprises.ts:542-543`), so early harvest is refused with `NOT_READY`.
- Yield now depends on biology rather than a flat constant: `surviving = round(fingerlings * survivalPct/100)`, `growthFactor = min(1, growthDays/FISH_GROWTH_DAYS)`, `quantityLb = round(surviving * 1.5 * growthFactor)` (`:544-549`), with `NO_SURVIVORS` when zero (`:550`). Probe: 100 fingerlings yielded 77 lb when cared (survival 52.6%) and 60 lb uncared (survival 40%).
- A grade is derived from pond health via `fishGrade` and stored on the lot (`src/farmbench/engine/animal-enterprises.ts:575`; thresholds at `:41-45`), rather than a fixed `'A'`.
- Duplicate lot ids are fixed: the lot id now uses `uniqueNoticeId('FISH-${pondId}-${yearIndex}-${day}', state.inventory)` (`:551-554`). Probe: two same-year harvests produced `FISH-POND-0-1-0-121` and `FISH-POND-0-1-0-241`, both distinct. (F6 FIXED)
- Harvest clears the stocked pond's fingerlings/growth/health/care/water fields so the same pond can be restocked (`:578-605`), and the result names `enablingTool: 'sell_fish'` (`src/farmbench/tools/registry/crop-animal-expansion.ts:463-467`).
- The pond harvest is additive: the work order is appended to `state.workOrders` and no other domain is touched (`src/farmbench/engine/animal-enterprises.ts:555-566`).

## What is broken or missing now

- **The work order is pro-forma.** `createFishHarvestWorkOrder` sets `plan.timeHours = pond.acres`, `areaRateAcH = pond.acres`, `effectData: { kind: 'harvest_crop', cropId: 'fish' }` (`src/farmbench/engine/animal-enterprises.ts:240-255`), but `harvestFishPond` simply flips its status to `complete` (`:555-557`). No machine, operator, crew capacity, wage posting, or scheduler activation is involved. Probe: ledger posting count was unchanged (278 -> 278) across harvest. (N5)
- The `NO_CREW` guard in the wrapper only fires when `state.labour !== undefined && state.labour.workers.length === 0` (`src/farmbench/tools/registry/crop-animal-expansion.ts:446-452`). The default opening state has `labour === undefined` (probe), so a pond-only farm skips the check entirely and harvests with no crew.
- **`start_fish_harvest_work_order`, named as the `enablingTool` in three rejection paths (`src/farmbench/engine/animal-enterprises.ts:528,539`), is not a registered tool** (probe `listTools().some(...) === false`). An agent that follows the hint gets `UNKNOWN_TOOL`. The wrapper auto-books the order, so the hint should point at `harvest_fish_pond` (retry) or `activate_work_order`. (N5)
- Yield is still capped by the flat 1.5 lb/fingerling and 120-day growth; acres and stocking density affect only the cap, not the biological yield, so effort beyond care cannot improve pounds per fish. (F4 residual)
- There is no season check on harvest; the 60-330 window is notice-only. (N8)

## Exact fixes

1. Register a `start_fish_harvest_work_order` tool that calls `createFishHarvestWorkOrder` and returns `workOrderId`/`enablingTool: 'activate_work_order'`, or change the three `enablingTool` values at `src/farmbench/engine/animal-enterprises.ts:528,539` (and the wrapper at `src/farmbench/tools/registry/crop-animal-expansion.ts:438-440`) to `harvest_fish_pond` and rely on auto-booking.
2. Make harvest settle through the scheduler: require an activated order with a bound machine/operator, charge published labor (`POND_HARVEST_LABOUR_CENTS_PER_ACRE`) in a balanced posting, and check `capacityResourcesForState` crew slots before flipping status to `complete` (`src/farmbench/engine/animal-enterprises.ts:523-557`), mirroring `maybeActivateCropWorkOrder` (`lat.md/tool-domains.md#Work-order tools`).
3. Remove or fix the `NO_CREW` condition at `src/farmbench/tools/registry/crop-animal-expansion.ts:446-452` so an owner-only pond farm either hires crew or pays a published owner-labor charge.
4. Derive `FISH_LB_PER_FINGERLING` from pond acres, stocking density, accumulated growth and weather instead of a constant (`src/farmbench/engine/animal-enterprises.ts:546-549`), and enforce the season window in `harvestFishPond`.
5. Add tests: ledger delta > 0 across a scheduler-backed harvest; two same-year harvests keep distinct lot ids; `start_fish_harvest_work_order` hint resolves to a registered tool.
