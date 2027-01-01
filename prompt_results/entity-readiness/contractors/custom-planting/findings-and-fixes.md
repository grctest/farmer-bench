# Findings and fixes — `plant` custom planting contractor

Re-derived on 2026-12-28 from the current tree. Evidence class: **source-verified** only. No runtime probe was performed.

## Finding summary

| Id | Severity | Finding | Location |
|---|---|---|---|
| F-01 | Critical | Booking does not satisfy the owned planter/operator binding; the planter-less persona cannot execute its own hire | `registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `registry-work-order-activation.ts#activateOperationWorkOrder` |
| F-02 | Medium | Zoned `plant_field` accepts `bookingId`/`booking_id` in the gate but drops them from `effectData` | `registry-work-order-planting.ts#createZonedPlantingWorkOrder` |
| F-03 | Medium | Capacity strips misattribute multi-week bookings and stamp booking quotes with year 0 | `observe-views.ts` contractor block; `foundation.ts#sharedMarketReport` |
| F-04 | Medium | Observation omits seed availability for the booked crop | `observe.ts` / `observe-views.ts` |
| F-05 | Medium | Capacity scan ignores planting window and soil-temperature gate | `contractor-capacity.ts#nextWeekWithCapacity`, `#nextWeekWithCapacityFor` |
| F-06 | Low | Horizon is 8 weeks, not the 9-week scan named in the prompt | `hire-contractor.ts` horizon check, `machinery.ts` `weekCount = 8` |
| F-07 | Low | `zoneStandPlanterParity` has no source caller | `crop-zones.ts#zoneStandPlanterParity` |

---

## F-01 — Critical: contractor crew never substitutes for an owned planter/operator

**What the source says**

- Immediate `plant` is correctly refused, and a booking is created in `scheduled`.
- To complete, `plant_field` must create a `plant_crop` work order and bind it.
- `createPlantingWorkOrder` → `maybeActivateCropWorkOrder(..., { requireRunnable: true })` → `activateCropWorkOrderCore` → `bindRunnableCropWorkOrder` (`registry-work-order-planting.ts:1715-1718`, `registry-work-orders.ts:2861-2877`).
- `bindRunnableCropWorkOrder` only considers `state.machinery.machines` (owned, delivered, serviceable) and `W-owner`/employed workers (`registry-work-order-zones.ts:284-400`).
- `activateOperationWorkOrder` rejects the sentinel `machineId: 'CONTRACTOR'` with `UNKNOWN_ID` (`registry-work-order-activation.ts:238-244`).
- Nothing maps a `contractor_booking` to a machine/operator for `plant_field`. Night settlement requires a bound `plant_crop` order to exist; it will not synthesize a stand (`coop-system.ts:1032-1046`, `1085-1094`).

**Impact** — the exact prompt persona ("needs a crop planted on time but does not own a planter") books capacity, then `plant_field` returns `NO_CAPABLE_EQUIPMENT` (no owned planter). The booking defers three times and is forfeited (25% + −3 standing). Cost and standing are burnt without a crop.

**Fix**

Change `bindRunnableCropWorkOrder` (and `activateCropWorkOrderCore`) to accept a validated `contractorBookingId` on the proposed order and, when present, treat the booking as the machine and operator authority:

- stamp `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` on the `plant_crop` order (same sentinel `contractorBookingWorkOrder` already uses, `coop-system.ts:924-958`),
- bypass the owned-fleet lookup and the crew-hour charge for that order only,
- teach `activateOperationWorkOrder` / `machineCapabilityVerdict` to admit the `'CONTRACTOR'` sentinel when and only when the order's `effectData.bookingId` resolves to a live `plant`/`drill` booking for that field and window,
- ensure the sentinel does not wear or fuel an owned machine.

Do **not** loosen the gate for unbooked work orders.

**Positive regression scenario** — start from a farm with no planter (`machinery.machines` without a `planter_*` row), book a `plant` window via `hire_contractor`, buy seed, call `plant_field` with the booking id. Assert: work order exists with `machineId === 'CONTRACTOR'`, scheduler binds and completes it without adding fleet wear/hours, `fields[].cropStand` is non-null, Night posts exactly one `contractor_expense` debit for `ratePerAcre × acres`, +2 standing.

**Negative regression scenario** — same farm, call `plant_field` with no booking id or with a booking id belonging to another field: assert `NO_CAPABLE_EQUIPMENT` (or `UNKNOWN_BOOKING`) and that no work order is bound with the `'CONTRACTOR'` sentinel. A booking from a previous year or already used must not authorise the sentinel.

---

## F-02 — Medium: zoned `plant_field` loses the camelCase booking id

**What the source says**

- `contractorBookingForPlanting` accepts `contractorBookingId`, `contractor_booking_id`, `bookingId`, `booking_id` (`registry-work-order-planting.ts:268-275`) and is called before the zoned/legacy split (`:797-805`).
- The zoned branch (`createZonedPlantingWorkOrder`) re-reads only `contractorBookingId` and `contractor_booking_id` (`:2171-2173`) and stamps that into `effectData.bookingId` (`:2216`).
- Canonical opening fields carry `zones` unconditionally (`scenario.ts:734-741`), so the zoned path is the default.

**Impact** — an agent that uses the documented camelCase `bookingId` (accepted by `plant_field`'s schema and gate) gets a work order with no `bookingId`. Night `boundPlantApplication` (`coop-system.ts:1032-1046`) never matches, so the booking defers and forfeits even though the crop was planted.

**Fix** — thread the validated `bookingGate.bookingId` into `createZonedPlantingWorkOrder` (pass it as an option to the function) instead of re-reading raw input; or extend the zoned `stringArgAny` to all four aliases. Delete the duplicated alias parse so the gate remains the single authority.

**Positive regression scenario** — zoned field (default opening), book `plant`, call `plant_field` with `bookingId` (camelCase). Assert `effectData.bookingId` equals the booking id and Night settles the booking (+ cost, +2 standing).

**Negative regression scenario** — zoned field, `plant_field` with `bookingId` pointing to a foreign-field or out-of-window booking: assert `UNKNOWN_BOOKING` / `BOOKING_WINDOW_CLOSED` and no `plant_crop` order created.

---

## F-03 — Medium: capacity strip misattributes multi-week bookings and pins booking quotes to year 0

**What the source says**

- The observation builds each service's 8-week strip with `booking.service === service && booking.weekIndex === weekIndex` and subtracts the full `booking.crewDays` in the first week only (`observe-views.ts:8205-8236`; the plant block `:8343-8375`). `contractor.bookings[]` already computes `crewDaysByWeek` (`:8152-8170`) but it is unused.
- The booking readout calls `contractorWeekQuote(seed, service, weekIndex)` without `yearIndex` (`:8124-8129`), so it defaults to year 0.
- The shared-market block filters current-week bookings with `Math.floor(((item.dueDay ?? 1) - 1) / 7) === contractorWeekIndex` and no year filter (`foundation.ts:1030-1040`).

**Impact** — multi-week bookings overstate week 1 and understate later weeks; next-year bookings are deducted from this year's strip; cross-year quotes are wrong. Agents planning from the published strip can mis-read availability and price.

**Fix** — in `quoteWeeksFor` (and the shared-market block) sum `crewDaysByWeek` per week and filter on `(item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex`; pass `item.dueYearIndex ?? state.clock.yearIndex` to `contractorWeekQuote` in the bookings map.

**Positive regression scenario** — a booking spanning weeks 5-6 for 6 crew-days: assert week 5 and week 6 each show 3 crew-days booked, remaining pct matches the gate's `bookedCrewDaysForWeek`, and week 7 is unaffected. A year-2 booking: assert year-1 strip is unchanged and the booking quote uses year 2.

**Negative regression scenario** — previous-year expired booking: assert it is not subtracted from the current year's strip and does not change `remainingCapacityPct`.

---

## F-04 — Medium: observation omits seed availability for the booked crop

**What the source says** — `buildObservation` publishes quotes, bookings, deadlines, `storage` (moisture/condition), `pendingInputs` counts and `fields[].soilTemperatureC` (`observe.ts:6038`; `observe-views.ts:5004`; `:8091-8210`), but no seed stock per crop. Seed state is only available through `get_inventory` or through a `plant_field` refusal (`INSUFFICIENT_INVENTORY`).

**Impact** — the prompt's "disclose ... seed availability" for a booked hire is unmet; an agent that plans solely from the daily observation will discover the seed shortfall only after calling `plant_field`, one round later than necessary.

**Fix** — extend `contractor.bookings[]` (or the top-level `inputs` block) with a bounded `seedAvailability: { cropId, requiredUnits, onHandUnits, shortfall }` derived from the persisted inventory and the booking's `cropId`/`seedUnits` spec using the same `seedInventoryForPlantOrder` helper (`input-market.ts`).

**Positive regression scenario** — booked `plant` with `cropId` and `seedUnits`; inventory holds enough seed: observation reports `shortfall: 0`. After buying less than needed: observation reports the shortfall equal to the `plant_field` refusal.

**Negative regression scenario** — no `cropId`/`seedUnits` in the written spec: observation omits the field (or reports null) without inventing a quantity.

---

## F-05 — Medium: capacity scan ignores planting window and soil temperature

**What the source says** — `nextWeekWithCapacity` scans remaining pct only (`contractor-capacity.ts:257-268`) and `nextWeekWithCapacityFor` scans available crew-days only (`:274-297`). Booking, quote and observation surfaces never consult `plantingWindowsForCrop` or `field.soil.temperatureC`. The crop window is only a separate `planting_window` deadline (`work-order-planning.ts:313-345`) and the soil gate only lives inside `plant_field` (`registry-work-order-planting.ts:1484-1516`).

**Impact** — the "next available week" can be outside the crop's planting window or too cold; the prompt's requirement that the scan find a slot satisfying both capacity and the soil-temperature gate is unmet.

**Fix** — add an optional `cropId`/`fieldId` context to `nextWeekWithCapacityFor`/`hire_contractor`'s horizon hint that restricts candidate weeks to `plantingWindowsForCrop(cropId)` (optimal window, or final-planting day) and excludes weeks where the soil-temperature gate would be zero; publish `minSoilTempC` and `finalPlantingRunDay` on the same quote row so the agent can verify it.

**Positive regression scenario** — a week with capacity but after `finalPlantingRunDay`: the scan skips it and returns a later valid week or `null`. A week with capacity and an in-window, warm-enough forecast: returned.

**Negative regression scenario** — crop with no published window: scan behaves as today (capacity only) and does not crash.

---

## F-06 — Low: 8-week horizon vs prompt's 9-week scan

**What the source says** — `get_machinery_status` and `get_contractor_market` publish `weekCount = 8` (`machinery.ts:671`, `2090`); `hire_contractor` rejects a `startWeek` beyond `currentAbsoluteWeek + 7` (`hire-contractor.ts:547-582`); `bookContractor` builds 8 candidate quotes (`contractor-capacity.ts:450-452`). The docs pin "exactly eight weeks" (`lat.md/tests/unit-root.md:77`).

**Impact** — documentation/prompt drift only; the surface is internally consistent at 8 weeks.

**Fix** — either update the prompt/spec wording to "8-week", or extend `weekCount`/the horizon constant and the tests to 9 if 9 weeks is the intended product. Prefer aligning the spec to the shipped 8-week design.

**Positive regression scenario** — assert the published quote array length equals the bookable horizon (+7) and that a `startWeek` at `current+7` books while `current+8` is refused.

**Negative regression scenario** — a request at `current+9` returns `CONTRACTOR_UNAVAILABLE` without mutating `scheduled`.

---

## F-07 — Low: dead planting-gate helper

**What the source says** — `zoneStandPlanterParity` is exported from `crop-zones.ts:625-647` and appears only at its declaration (`rg` count 1 across `src/`).

**Impact** — dead surface; no behaviour change.

**Fix** — either wire it into the zoned planting completion so a zoned stand's `targetPlantsPerAcre`/`planterDepthIn`/`downForcePsi` are checked against the booked expectations, or remove the export and any citation.

**Positive regression scenario** — zoned `plant_field` with matching depth/population: parity returns true and the stand persists the values.

**Negative regression scenario** — zoned `plant_field` with a mismatched population: parity returns false and the completion is refused or flagged.

---

## Re-verified prior prompts / notes (not re-reported)

- External-labor gating: confirmed (`hire-contractor.ts:238`, `registry.ts:1109-1111`, `dispatcher.ts:1234-1244`).
- Night +2/−3 settlement: confirmed (`coop-system.ts:820-867`, `:1565-1573`).
- C-03 (per-candidate capacity context in the hire hint): confirmed (`hire-contractor.ts:204-229`, `:450-465`).
- "Immediate hires still never persist crew-day drawdown": **not true of current source** — the immediate path persists `hire_contractor_crew:<year>:<week>:<service>` (`hire-contractor.ts:1483-1503`) and `bookedCrewDaysForWeek` reads it (`:156-164`). Confirmed resolved; not re-reported.

---

## Implementation status (2026-12-31)

All seven findings are **Implemented and verified**. Regression tests live in
`tests/unit/entity-readiness/contractors-custom-planting.test.ts` (CP-13..CP-19
added; CP-04/CP-12 updated for the current cancel/enable and external-labour
contract). The original 2026-12-28 source audit above is retained unchanged.

| Finding | Severity | Status | Files / symbols changed | Verification |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (contractor branch completes the `plant_crop` order with `machineId`/`operatorId: 'CONTRACTOR'` when a live matching booking exists, bypassing the owned fleet); `src/farmbench/engine/state/invariants.ts` (sentinel admitted) | CP-13: planter-less farm books `plant`, `plant_field` with the booking id succeeds, stand is `corn_early`, order is complete with `CONTRACTOR` ids, Night posts one `contractor_expense` and +2 standing; unbooked call still returns `NO_CAPABLE_EQUIPMENT` |
| F-02 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (uses the validated `contractorBookingForPlanting` gate and stamps `effectData.bookingId` for all four aliases) | CP-14: default zoned field, `plant_field` with camelCase `bookingId` produces `effectData.bookingId === booking.id` and a stand |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (contractor booking readout computes per-week `crewDaysByWeek` and quotes at `bookingYearIndex`; `contractorContext`/`bookedCrewDaysForWeek` in `src/farmbench/engine/contractor-capacity.ts` spread multi-week windows and filter `dueYearIndex`) | CP-15: two-week 6-crew-day booking adds exactly the per-week split to the strip and zero to other weeks; next-year booking leaves the current-year strip unchanged and its quote uses year+1 |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (booking row `seedReadiness` from `input-market.ts#seedAvailabilityForCrop`) | CP-16: short inventory reports `seedAvailable: false` + `enablingTool: 'order_input'`; sufficient inventory reports true/null; no `cropId` spec omits the field |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/planting-soil-forecast.ts` (`plantingWindowGateForCrop`, `plantingWindowAllowsWeek`, `plantingSoilTempPredicate` now rejects weeks past the final planting day); `src/farmbench/tools/registry/machinery/hire-contractor.ts` (horizon hint and next-week hint pass the combined gate and publish `minSoilTempC`/`finalPlantingRunDay`); `src/farmbench/tools/registry/machinery.ts#contractorMarketView` (accepts `fieldId`/`cropId`, filters `nextAvailableWeek` by soil/window, publishes `minSoilTempC`, `finalPlantingRunDay`, `projectedSoilTempC`, `soilTempEligible`, `plantingWindowEligible`); `src/farmbench/engine/observe-views.ts` (quote rows publish `minSoilTempC`, `projectedSoilTempC`, `soilTempEligible` and filter `plantNext` by the seedbed gate) | CP-17: accept predicate skips a blocked week; lastWeek/final-day boundary; market rows publish the gate fields; late-season plant scan returns `null` while till still has capacity |
| F-06 | Low | Implemented and verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts` (horizon current..+8, `horizonEndWeek = currentWeek + 9`, nine-week scan); `src/farmbench/engine/contractor-capacity.ts#bookContractor` (nine-week candidate scan); `lat.md/tests/unit-root.md` already describes the nine-week scan over the eight-week surface | CP-18: `currentWeek + 8` is not rejected as horizon, `currentWeek + 9` returns `CONTRACTOR_UNAVAILABLE` with `horizonEndWeek`, `minSoilTempC`, `finalPlantingRunDay`; `tests/contractor-quote.test.ts` nine-week horizon test passes |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts` (calls `zoneStandPlanterParity` after a zoned `plant` stand is written and throws on mismatch); `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (carries `planterDepthIn`/`targetPopulationPerAcre`/`downForcePsi` into `effectData`) | CP-19: parity returns true on matching values and false on drift; zoned `plant_field` persists the values and `applyZoneDECommit` passes parity |

### Intentional behaviour changes

- A booking that has already been fulfilled by the enabling `plant_field` now
  returns `BOOKING_ALREADY_ENABLED` from `cancel_contractor_booking` instead of
  forfeiting 25% (shared with the custom-drilling fix). It settles in full at
  Night.
- `cancel_contractor_booking` is no longer in `EXTERNAL_LABOR_GATED_TOOLS`: a
  live booking can always be returned to the market even when external labour is
  turned off (shared with the custom-drilling fix).
- A planter-less farm's completed `plant_crop` order now keeps the `'CONTRACTOR'`
  machine/operator sentinel instead of clearing to `null`, so the contractor
  authority is observable on the persisted order.

### Comparison / golden artifacts

No golden or reference-year artifacts were regenerated. The only cross-cutting
output changes are additive market/observation fields for plant/drill rows and
the booking stand; no golden comparison was run in this task.
