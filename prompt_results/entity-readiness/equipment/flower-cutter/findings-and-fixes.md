# Findings and fixes

Re-derived from the current tree on 2026-12-29. Evidence class `source-verified`
(no runtime probe). Each finding includes the exact file/symbol fix and proposed
positive/negative regression scenarios.

## Ranked findings

### FC-F1 — High — Per-cut worker wage posting is bypassed on the scheduler path

**Where:** `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` →
`withReleasedBindings` (sets `operatorId: null`); `src/farmbench/engine/scheduler/index.ts:2706`
passes `progressed.order` (not `progressed.operatorId`) into
`applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-completion.ts:1502`
calls `postFlowerCutLabour({ workerId: order.operatorId ?? '' })`.

**Why it matters:** `progressed.operatorId` deliberately preserves the worker who
worked the tick (see `SchedulerResult.progressed` comment), but settlement is given
the completed order whose `operatorId` has already been released. The result is that
`postFlowerCutLabour` always receives `""` from the scheduler and the per-cut
worker wage/hours branch (`flowerCutLabour.postings`) is never written; the cut
falls back to the `ownerCrewFallback` cash posting (or refuses when no employed
crew exists). This breaks the prompt's "per-cut labour hours and wage posting"
constraint.

**Fix:** In `scheduler/index.ts`, pass the pre-release operator id into settlement,
e.g. call `applyCropWorkOrderCompletion(next, { ...progressed.order, operatorId: progressed.operatorId }, ...)`,
or add an explicit `operatorId` parameter threaded through
`applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion` →
`postFlowerCutLabour`. Update `src/farmbench/engine/crop-completion.ts` to use that
param and keep `ownerCrewFallback` for genuinely unstaffed owner runs.

**Regression (positive):** fixed-seed single-acre `cut_flowers` harvest with one
employed worker; assert one `flowerCutLabour` posting, wage accrual = hours ×
hourlyWageCents, and no `Flower cut labour` cash ledger fallback.
**Regression (negative):** no employed worker and no owner fallback; expect
`WORKER_NOT_EMPLOYED` notice and unchanged stand.

### FC-F2 — High — No schedulable flower-cut operation; specialty not bound

**Where:** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`
(no `cut_flowers`); `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`
(`harvest: 'machine_operator'`, no `cut_flowers`); `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`
and `equipment.json` advertise `cut_flowers` capability/operation.

**Why it matters:** the flower cutter is "crew-operable" only through the generic
`harvest` work order, which requires a `machine_operator` specialty. A worker with
the published `flower_cutter` specialty is actually rejected by
`operatorQualifiedForOperation` for the harvest op (`requiredSpecialty !== effectiveSpecialty`),
so the cutting-crew specialty (`workforce.ts#WORKER_SPECIALTIES.flower_cutter`,
`SPECIALTY_FOR_CARE_TASK.flower_cut`) is disconnected from the action that settles
the cut. The crew book (`manage_harvest`) is a contractor booking, not a
qualified-worker binding.

**Fix:** Add `'cut_flowers'` to `WORK_ORDER_OPERATIONS`, map
`SPECIALTY_FOR_OPERATION.cut_flowers = 'flower_cutter'`, and have
`registry-work-order-harvest.ts#createHarvestWorkOrder` (and the zoned path) use
`operation: 'cut_flowers'` for flower stands, with capability check on
`capabilities.includes('cut_flowers')`. Alternatively, special-case flower-crop
harvest in `operatorQualifiedForOperation` to require `flower_cutter`.

**Regression (positive):** flower harvest order binds only a
`flower_cutter`-specialised worker; a `machine_operator` alone is refused.
**Regression (negative):** `corn` harvest with the cutter is refused by crop scope.

### FC-F3 — Medium — Double labour charge for a custom-cut crew

**Where:** `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` posts
`cut_flowers` crew cost `48,000c × acres` to `contractor_expense`; completion then
also posts `cutLabourCents` (from `crop-completion.ts`, ~`48,000 / 0.667` ≈
`71,964c/acre`) or a worker wage accrual.

**Why it matters:** the agent pays the custom crew and also pays the completion's
cut-labour line for the same cut. That inflates the flower cut cost and makes the
specific crop unprofitable for reasons unrelated to its real agronomy.

**Fix:** choose one authority. Either suppress the `cutLabourCents` / worker posting
in `applyFlowerHarvestCompletion` when a custom crew covers the cut (record the crew
id on the order/effectData), or make `bookCustomCrew` a booking-only row with the
labour settled at completion.

**Regression (positive):** book a crew, then settle the cut; exactly one labour
debit appears (crew OR completion, not both).
**Regression (negative):** no crew and no completion crew; expect no double charge.

### FC-F4 — Medium — Cooler capacity is advisory at the cut

**Where:** `src/farmbench/engine/crop-completion.ts` calls `flowerCoolingGate` (only
existence/serviceability) at harvest; `flowerCoolerCapacityGate` (`COOLER_FULL`) is
only called from `tools/registry/storage.ts#holdFlowers`.

**Why it matters:** the prompt requires "cooler capacity gates how many bunches can
be accepted and a full cooler blocks the order with a next step." Today a cut can
mint more bunches than the cooler holds; the failure only appears later at hold time.

**Fix:** in `applyFlowerHarvestCompletion` (and `crop-zone-commit.ts`'s zone path),
call `flowerCoolerCapacityGate` with the predicted bunch quantity before minting; on
overflow queue the order with `COOLER_FULL` and an enabling tool (`manage_storage` /
`build_structure`). Keep `flowerCoolingGate` for existence.

**Regression (positive):** cooler with enough remaining capacity → lot holdable.
**Regression (negative):** cooler at capacity → `COOLER_FULL` with no lot minted,
order queued with stand intact.

### FC-F5 — Medium — Two conflicting per-cut hour authorities

**Where:** `src/farmbench/engine/labor.ts#FLOWER_CUT_HOURS_PER_ACRE` (12/8 h/ac,
used by `flowerCutHoursForAcres`/`postFlowerCutLabour`) vs
`#FLOWER_CUT_STEM_CUT_RATE` = 2500 and `#flowerCutBookedHours` (used by
`labor-system.ts:638` for Night order hours). For a 1-acre cut_flowers stand at
12,000 bunches/ac × 10 stems, `flowerCutBookedHours` = 48 h, clamped to 24 h, while
settlement books 12 h.

**Why it matters:** the `flowerCutHoursValueFactor` used for the lot price and the
`cutLabourCents` is derived from 12 h, whereas the worker's fatigue/pay hours in the
Night pass use 24 h. Two "hours" figures for one cut mean the labour bill and the
value haircut are not consistent.

**Fix:** make one function authoritative (recommend `flowerCutBookedHours` driven
by the published stem rate, with the acre rate as fallback) and use it in both
`postFlowerCutLabour` and the Night labour pass.

**Regression (positive):** `flowerCutHoursForAcres` and
`flowerCutBookedHours(crop, acres, fullYield)` agree for a synthetic stand.
**Regression (negative):** changing one constant breaks a shared test.

### FC-F6 — Medium — Bloom window / per-cut labour absent from the primary observation

**Where:** `src/farmbench/engine/observe.ts#buildObservation` publishes
`flowerEnterprise` and `flowerCooler`; the cut-cycle block (`flowerCutting`:
`cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut`, `enablingTool`) is only in
`src/farmbench/tools/registry/observability.ts` (`get_field_status`).

**Why it matters:** the prompt requires the bloom window, rain risk, per-cut labour
and next enabling tool to reach the observation before the agent commits.

**Fix:** move/lift `flowerCutting` into the field block built by
`buildObservation`, and add the per-cut labour estimate (`FLOWER_CUT_HOURS_PER_ACRE`
× acres) and next enabling tool (`harvest_field`, `manage_harvest`, `build_structure`,
`buy_ppe`).

**Regression (positive):** the main observation includes `flowerCutting` and
`enablingTool`.
**Regression (negative):** non-flower crops remain unchanged.

### FC-F7 — Low — Owner-only or crewless farm refuses a flower cut

**Where:** `src/farmbench/engine/crop-completion.ts` `ownerCrewFallback` requires
`order.operatorId === null || undefined`; but `completeWorkOrder` always clears
`operatorId` and `postFlowerCutLabour` has no `W-owner` handling.

**Why it matters:** with FC-F1 the fallback may fire on a farm with an employed
crew, but a farm with no employed crew cannot complete a flower cut at all even
with a booked custom crew (the crew is not a `labour.workers` row). This blocks a
legitimate flower path.

**Fix:** treat `W-owner` explicitly in `postFlowerCutLabour` as the owner crew path
(charge `cutLabourCents` / zero owner wage), or make `ownerCrewFallback` depend on
the recorded crew booking rather than a null operator.

**Regression (positive):** owner-only farm with a booked custom crew completes one
flower cut and books the crew cost once.
**Regression (negative):** no crew and no PPE → `PPE_REQUIRED` / queued.

## Resolved / not re-reported (per current source)

- COMMON-06 (`recommendationId` in `buy_machine`): admitted by
  `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`; `buy_machine` reads it.
- COMMON-08 (lay-up silent no-op): `lay_up_machine` is provider-visible and returns
  explicit codes plus one 8,500c ledger line.
- Invariants now run post-invoke in `runner/dispatcher.ts:1660`.
- `applyMachineOdometer` runs unconditionally each phase.
- The single `flower_cutter` catalog row with exact
  `[cut_flowers, sunflower_flowers]` scope exists.
