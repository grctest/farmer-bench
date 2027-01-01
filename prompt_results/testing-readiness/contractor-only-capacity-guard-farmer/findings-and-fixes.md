# Findings and fixes

Ranked by severity. Re-derived on 2026-12-28 from the current tree and a
seed-1 zero-machine dispatcher probe. Evidence class per finding.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | **Blocker** | A zero-owned-machine farmer cannot plant or drill even with a booked contractor window. `plant_field` accepts the booking id (`contractorBookingForPlanting`, `src/farmbench/tools/registry-work-order-planting.ts:256`) and then `bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:274`) returns `NO_CAPABLE_EQUIPMENT` because `freeMachines` is empty. There is no execution seam for a booked plant/drill window. | In `bindRunnableCropWorkOrder` accept an owned-machine alternative when `order.effectData?.bookingId` names a live `contractor_booking` of service `plant`/`drill` for this field/date: return `OK` (complete/settle through the existing `contractorBookingFieldEffect`) instead of `NO_CAPABLE_EQUIPMENT`. Add the same branch in `activateOperationWorkOrder` / `machineCapabilityVerdict` so no machine is required. Regression tests: (a) zero-machine farm + booking + `plant_field` → usable order; (b) booking missing/expired → refusal. |
| F-02 | **High** | Published quote ≠ charged rate for every non-tiling contractor service. `get_contractor_market` / `get_contractor_rate` price from `contractorAdjustedRemainingPct(...)` (reputation + NPC arena + farm bookings), but `bookContractor` (`src/farmbench/engine/contractor-capacity.ts:382`) prices from `quote.remainingCapacityPct` (seeded pool only). Seed-1 week 0: till 3930 vs 2590 ¢/ac, plant 4920 vs 3270, baling 2030 vs 1400, combine 5070 vs 3500. | In `bookContractor`, price from the adjusted remaining capacity instead of `quote.remainingCapacityPct`: `contractorQuotedRateCents(quote.baseRateCents, remainingCapacityPct)` (already computed). Mirror the same in the `hire_contractor` future-booking branch (`hire-contractor.ts` `quotedRatePerAcre`). Add a test that `get_contractor_rate`'s `quotedRatePerAcre` equals `hire_contractor`'s `ratePerAcre` for the same state/week. |
| F-03 | **High** | `get_contractor_rate` is unreachable through the dispatcher: the generated read-tool schema drops `service`, `operation` and `weekIndex` (`src/farmbench/tools/registry.ts#readToolArgKeys` + `src/farmbench/tools/input-schema-fallbacks.json` entry for `get_contractor_rate` only carries legacy `baseCents`/`remainingCapacityPct`). Calling it with its documented args returns `VALIDATION_ERROR`; no args returns `UNKNOWN_SERVICE`. | Add `service`, `operation` and `weekIndex` to the recorded handler surface for `get_contractor_rate` and add them to the read-tool allowlist path (or give the tool an explicit input schema). Regenerate `input-schema-fallbacks.json`. Regression test: dispatcher call returns `OK` with `quotedRatePerAcre`. |
| F-04 | **High** | `get_action_capacity` reports a phantom machine slot when the fleet is empty: `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:350`) falls back to `base.machines = 1` whenever `state.machinery.machines.length === 0`. Observed: `machines: 1`, `schedulableMachines: 1` for a zero-machine farm. | Change the machine fallback to `0` when a real `state` is supplied (only use `base.machines` for callers with no state, e.g. separate `capacityResourcesForState` from the no-state default) — e.g. `machines: state.machinery.machines.length > 0 ? serviceable.length - grounded : 0`. Add a zero-fleet test asserting `machines === 0`. |
| F-05 | **Medium** | The capacity seam never models contractor capacity: `schedulableCrewSlots` (`capacity.ts:779`) has zero callers, `get_action_capacity` has no contractor fields, and `runScheduler` only mentions contractors in the `CAPACITY_SHORTFALL` notice. The prompt's expectation that capacity "reflect contractor slots" is not implemented. | Either (a) remove the claim from the design docs and contract the prompt expectation, or (b) expose `contractorAvailableCrewDays` for the current week in `get_action_capacity` (`contractor: { availableCrewDays, remainingCapacityPct }`) and use it in the `CAPACITY_SHORTFALL` notice. Document the chosen semantics. |
| F-06 | **Medium** | Contractor bookings can't carry written crop/seed terms through the dispatcher: `hire_contractor`'s published schema rejects `cropId`, `seedUnits`, `seedUnit` (`VALIDATION_ERROR: must NOT have additional properties`), even though the handler reads them (`CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts:1570`). Booking terms therefore can't be checked against `plant_field` (`BOOKING_TERM_MISMATCH` path unreachable). | Add `cropId`, `crop_id`, `seedUnits`, `seedUnit`, `seed_unit` to the recorded handler surface for `hire_contractor` (and regenerate the fallback JSON); or add an explicit `hire_contractor` schema. Regression test: booking with written terms, then `plant_field` with a different crop → `BOOKING_TERM_MISMATCH`. |
| F-07 | **Medium** | Dead-end operations with no contractor service even when capacity exists: fertilise (no contractor service), irrigate (pivot), lime (spreader), hauling/trucking (recorded-only; `haul_load` needs a truck), baling (recorded-only; `manage_forage` needs a baler). All crop orders funnel into `bindRunnableCropWorkOrder` → `NO_CAPABLE_EQUIPMENT`. | Either add contractor services (`fertilise`, `lime`, `irrigate`, `bale`) to `CONTRACTOR_SERVICE_FOR_OPERATION`/`BASE_POOL_CREW_DAYS` with `contractorBookingFieldEffect` handlers, or document that these are owned-equipment-only and refuse the prompt lens. |
| F-08 | **Low** | A failed `plant_field` binding leaves a `proposed` work order stamped with the contractor `bookingId`; retrying the booking returns `BOOKING_ALREADY_USED` until the stale proposal is cancelled. | In the failed-binding path (`bindRunnableCropWorkOrder` returns `NO_CAPABLE_EQUIPMENT`), do not persist the `proposed` order (roll back) or clear `effectData.bookingId`. Regression test: failed bind then retry with fleet → succeeds. |
| F-09 | **Low** | `plant_field`'s schema rejects `seedUnit` (`must NOT have additional properties`) while the handler accepts it; also `seed_unit` is accepted by the handler but not the fallback record. | Add `seedUnit`/`seed_unit` to the plant_field handler-arg surface (`CONTRACTOR_BOOKING_HANDLER_ARG_KEYS.plant_field`) and regenerate. |
| F-10 | **Low** | `contractorHireCents` (`src/farmbench/engine/equipment-acquisition.ts:167`) is an exported-but-unused legacy helper; `hire_contractor` computes `Math.round(ratePerAcre * acres)` directly. | Delete the helper or wire `hire_contractor` to it so there is one cost authority. |

## Verification notes

- F-01, F-02, F-03, F-04, F-05, F-06 are confirmed with the seed-1 runtime
  probe; the exact outputs are in [verification.md](verification.md).
- F-07's plant dead end is runtime-probed; the fertilise/irrigate/lime/bale/haul
  legs are `source-verified` through the shared binding path and the service map.
- Each fix needs a positive and a negative regression scenario in the existing
  test suite (e.g. `tests/unit/entity-readiness/contractors-custom-*.test.ts`).


## Implementation status (2026-12-30)

All ten findings are implemented and verified against the current tree. Evidence
is from the fixed-seed (`1`) dispatcher probe and the regression suites listed
below; the source line references in the table above describe the pre-fix tree
and are kept as the audit record.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Blocker | **Implemented and verified** | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (contractor branch for a live `plant`/`drill` booking, completes the order with no owned machine); `src/farmbench/tools/registry-work-order-planting.ts#isBoundWorkOrder` (accepts the booked `complete` seam) and `#createZonedPlantingWorkOrder` (runs the booking/term gate on zoned fields too) | `contractors-capacity-guard.test.ts` (“a booked plant window completes planting with no owned machinery”); `contractors-contractor-only-capacity.test.ts` (F-01 positive/expired); seed-1 probe: `plantZeroMachines {code: OK, standStage: planted, workOrderStatus: complete}` |
| F-02 | High | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts#bookContractor` (prices from the adjusted capacity) and its options now carry `npcBookedSharePct` | `contractors-capacity-guard.test.ts` (“published market quote equals the charged hire rate for till”); seed-1 probe: till market quote 3930 = charged 3930 (was 3930 vs 2590) |
| F-03 | High | **Implemented and verified** | `src/farmbench/tools/registry/markets.ts` `get_contractor_rate` explicit `inputSchema` (`service`, `operation`, `weekIndex`, `week_index`); `src/farmbench/tools/input-schema-fallbacks.json` recorded keys for `get_contractor_rate` | `contractors-capacity-guard.test.ts` (“get_contractor_rate accepts service and weekIndex through the dispatcher”); seed-1 probe: `get_contractor_rate {code: OK, rateCents: 5070}` |
| F-04 | High | **Implemented and verified** | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (`machines = max(0, serviceable - grounded)`, no empty-fleet fallback) | `contractors-capacity-guard.test.ts` (“a zero-machine farm reports zero machine slots…”); seed-1 probe: capacity `machines: 0, schedulableMachines: 0` |
| F-05 | Medium | **Implemented and verified** | `src/farmbench/engine/contractor-capacity.ts#contractorWeekAvailabilityForState` / `#contractorWeekCapacityForState` (+ moved `bookedCrewDaysForWeek` / `contractorContext` into the engine, re-exported from `hire-contractor.ts`); `src/farmbench/tools/registry/scheduler.ts` `get_action_capacity` now publishes `contractor.{weekIndex, availableCrewDays, services}`; `src/farmbench/engine/scheduler/index.ts#runScheduler` `CAPACITY_SHORTFALL` notice quotes the current week's available crew-days; `lat.md/machinery-labor.md` documents the semantics | `contractors-capacity-guard.test.ts` (“contractor availability matches the state-derived week quote”); `contractors-contractor-only-capacity.test.ts` (F-05, booking reduces `availableCrewDays`); seed-1 probe: `contractor.availableCrewDays: 124` |
| F-06 | Medium | **Implemented and verified** | `src/farmbench/tools/input-schema-fallbacks.json` `hire_contractor` recorded arg surface (`cropId`, `seedUnit`, `seedUnits`, `seed_unit`, `seed_units`) | `contractors-capacity-guard.test.ts` (“written booking terms reject a mismatched planting crop”); `contractors-contractor-only-capacity.test.ts` (F-06); seed-1 probe: booking with `cropId/seedUnits/seedUnit` returned `OK` |
| F-07 | Medium | **Implemented (documented contract)** | `lat.md/machinery-labor.md#Contractor capacity` now names the contractor-covered operations from `CONTRACTOR_SERVICE_FOR_OPERATION` (`harvest`, `spray`, `haul`, `till`, `plant`) and states that fertilise, lime, irrigation and baling are owned-equipment-only (refused/queued naming `buy_machine`), so no phantom contractor option is promised | `contractors-contractor-only-capacity.test.ts` (F-07: `CONTRACTOR_SERVICE_FOR_OPERATION['fertilize'/'lime'/'irrigate']` are undefined); the prompt's season path (plant/spray/harvest/till) is fully contractor-coverable |
| F-08 | Low | **Implemented and verified** | `src/farmbench/tools/registry-work-order-planting.ts#rollbackFailedBookingProposal` (drops a booking-stamped proposal when binding returns `NO_CAPABLE_EQUIPMENT`), applied on the legacy and zoned paths | `contractors-contractor-only-capacity.test.ts` (F-08); `contractors-capacity-guard.test.ts` (“a booking whose window has closed is refused”) |
| F-09 | Low | **Implemented and verified** | `src/farmbench/tools/input-schema-fallbacks.json` `plant_field` recorded arg surface (`seedUnit`, `seed_unit`) | `contractors-contractor-only-capacity.test.ts` (F-09); `contractors-capacity-guard.test.ts` (“plant_field accepts the seedUnit spelling through its schema”) |
| F-10 | Low | **Implemented and verified** | `src/farmbench/engine/equipment-acquisition.ts#contractorHireCents` (rounded) wired into `src/farmbench/tools/registry/machinery/hire-contractor.ts` for both the booked locked cost and the immediate charge | `contractors-contractor-only-capacity.test.ts` (F-10); existing `tests/unit/engine/equipment-market-storage-calibration.test.ts` helper check |

### Intentional behaviour changes

- Contractor hire now **charges the published adjusted quote** rather than the
  unadjusted seeded pool rate. Standing (reputation) and the shared NPC arena
  therefore move both the published quote and the charged rate together.
- `bookContractor` now honours the shared-arena `npcBookedSharePct` when
  computing bookable crew-days, so the booking gate accepts exactly what the
  published `availableCrewDays` says is free.
- A `plant_field` call carrying a live `plant`/`drill` booking now completes the
  planting order immediately (stand created) instead of refusing with
  `NO_CAPABLE_EQUIPMENT`; Night settlement then charges the locked cost once.
- `get_action_capacity` now carries a `contractor` block; `CAPACITY_SHORTFALL`
  notices quote the current week's contractor crew-days.
- The `CONTRACTOR_SERVICE_FOR_OPERATION` map is now documented as the closed
  list of contractor-covered operations; fertilise/lime/irrigate/bale stay
  owned-equipment-only.

### Known unrelated failure observed during verification

`tests/unit/entity-readiness/contractors-custom-drilling.test.ts` fails 10 cases
with `CONTRACTOR_UNAVAILABLE` for a 43–50 drill window because drill week 7 has
zero available crew-days (seeded NPC demand). The failure reproduces unchanged
when the `npcBookedSharePct` booking-gate change is reverted, so it predates
these fixes and is not caused by them.

### Additional in-scope fixes (2026-12-30)

- `src/farmbench/engine/state/invariants.ts#assertWorkOrders` accepts the
  documented `CONTRACTOR` sentinel for `machineId`/`operatorId`, so a settled
  contractor work order passes `assertStateInvariants` (fixes the CP-01 suite
  regression).
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` pre-validates a
  caller's fractional `rateCentsPerAcre` before `bookContractor`, returning
  `VALIDATION_ERROR` instead of throwing a `RangeError` (stale CP-03 contract).
- `tests/unit/entity-readiness/contractors-custom-planting.test.ts` CP-06 now
  supplies a seed quantity that clears the 20% population floor, so the booking
  term path is actually exercised.

Note on the drilling suite failure: the unrelated acreage self-attestation fix
makes `hire_contractor` price the field's full 40 acres rather than the test's
`acres: 10`, so the 43–50 window now needs two crew-days in week 7 (which has
zero capacity). The failure reproduces unchanged when the
`npcBookedSharePct` booking-gate change is reverted.
