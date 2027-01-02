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

## Implementation status (2027-01-02)

All seven findings were re-checked against the current tree and closed. Regression
coverage lives in `tests/unit/entity-readiness/equipment-flower-cutter.test.ts`
(9 tests, all passing) plus the existing `tests/cut-hours.test.ts`,
`tests/unit/engine/flower-cut-labour-gate.test.ts`,
`tests/unit/engine/cut-flowers-entity-readiness.test.ts` and
`tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts`.

### FC-F1 — High — Per-cut worker wage posting bypassed on the scheduler path

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  (`settledOperatorId = order.operatorId ?? order.lastOperatorId ?? null`, used for
  the labour posting, the owner fallback gate and `workerSkillFactor`);
  `src/farmbench/engine/crop-zone-commit.ts#settleZoneFlowerCutLabour`
  (uses `order.operatorId ?? order.lastOperatorId ?? 'W-owner'`). `completeWorkOrder`
  already stamps `lastOperatorId` before releasing the binding.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F1 the settled
  operator is the pre-release cutter who worked the cut" — completes an order via
  `completeWorkOrder` (operatorId null, lastOperatorId = worker), settles it, and
  asserts one `flowerCutLabour` posting with `workerId = worker` and positive pay and
  no `Flower cut labour` cash ledger line. Negative control: a `machine_operator`
  seam is refused for the flower harvest.
- **Intentional behavior change:** settlement now charges the actual cutter's wage
  hours instead of falling through to the owner/zero-wage path.

### FC-F2 — High — No schedulable flower-cut operation; specialty not bound

- **Status:** Implemented and verified (crop-aware harvest specialty gate).
- **Files/symbols changed:** no further source change required;
  `src/farmbench/engine/workforce.ts#requiredSpecialtyForOperation` already maps a
  `harvest` work order whose `effectData.cropId` is a flower crop to the published
  `flower_cutter` specialty, and `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`
  consumes that crop-aware requirement. `WORK_ORDER_OPERATIONS` stays the shared
  `harvest` vocabulary so the order still settles through the real flower harvest path.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F1 negative" and
  "FC-F2/SL-03 ..." assert `flower_cutter` binds a `cut_flowers` harvest, a
  `machine_operator` is refused, and a flower cutter is refused on a `corn` harvest.
  `tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` SL-03 also covers the
  specialty and `flower_cut` roster duty.

### FC-F3 — Medium — Double labour charge for a custom-cut crew

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  (`crewCoveredCut` via `customCrewCovers` skips `postFlowerCutLabour`/`cutLabourCents`
  and consumes the booking through `consumeCustomCrewCoverage`);
  `src/farmbench/engine/crop-zone-commit.ts#settleZoneFlowerCutLabour` applies the same
  single-authority rule on zoned cuts.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F3 a booked custom
  crew is the single labour cost for the cut" books a crew with `bookCustomCrew`,
  settles the cut, and asserts one lot, no worker posting and no additional
  `Flower cut labour` ledger line.

### FC-F4 — Medium — Cooler capacity advisory at the cut

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  calls `flowerCoolerCapacityGate` before minting: a full cooler refuses with
  `COOLER_FULL` (no lot, stand intact); partial room caps the cut and reports the
  overflow. `src/farmbench/engine/crop-zone-commit.ts` applies the same gate on the
  zoned path.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F4 a full cooler
  refuses the cut with COOLER_FULL and mints no lot"; existing
  `cut-flowers-entity-readiness.test.ts` CF-02 covers capacity capping and overflow.

### FC-F5 — Medium — Two conflicting per-cut hour authorities

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/labor.ts#flowerCutBookedHours`
  now delegates to `flowerCutHoursForAcres` (the published acre rate,
  `FLOWER_CUT_HOURS_PER_ACRE`) and uses `FLOWER_CUT_STEM_CUT_RATE` only as the
  fallback when no acreage rate exists. This makes settlement (`postFlowerCutLabour`),
  the value haircut and the Night labour pass (`labor-system.ts`) agree.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F5 the acreage rate
  is the single per-cut hour authority" asserts `flowerCutBookedHours === flowerCutHoursForAcres`
  for 1 and 4 acres and checks the settlement posting hours are the per-hand share.
  Existing `tests/cut-hours.test.ts` remains green.

### FC-F6 — Medium — Bloom window / per-cut labour absent from the primary observation

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/observe-views.ts#projectFieldBlocks`
  (the builder used by `buildObservation`) now publishes `flowerCutting.perCutLabour`
  (`crewSize`, `crewHours`, `perHandHours`, `costCentsPerAcre`, `costCents`,
  `enablingTool: 'manage_harvest'`) alongside the existing `gddToNextCut` and
  `enablingTool` cut-window readout; `src/farmbench/engine/observe.ts#FieldObservation`
  type extended. `flowerCutting` and `flowerOutlook` already reach the whole-field
  block through this builder.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F6 the primary
  observation publishes per-cut labour and the next tool" asserts
  `flowerCutting.enablingTool === 'harvest_field'`, `perCutLabour.crewHours`,
  `perHandHours` and `enablingTool === 'manage_harvest'`.

### FC-F7 — Low — Owner-only or crewless farm refuses a flower cut

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/labor.ts#postFlowerCutLabour`
  handles `W-owner` explicitly (records owner cut hours, zero wage, requires
  `cut_gloves`); `applyFlowerHarvestCompletion` resolves an unnamed completed order
  to `W-owner`; `src/farmbench/engine/harvest-logistics.ts#handHarvestCrewCovered`
  accepts the owner as a valid hand-harvest operator so an owner-only farm with a
  custom crew is not stranded.
- **Test/probe evidence:** `equipment-flower-cutter.test.ts` "FC-F7 an owner-only farm
  with a booked custom crew settles the cut once" and "FC-F7 an owner-only farm with
  no PPE refuses the cut with PPE_REQUIRED".

### Controlled verification commands

- `bun test tests/unit/entity-readiness/equipment-flower-cutter.test.ts` — 9 pass, 0 fail.
- `bun test tests/cut-hours.test.ts tests/unit/engine/flower-cut-labour-gate.test.ts tests/unit/engine/cut-flowers-entity-readiness.test.ts` — 20 pass, 0 fail.
- `bun test tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts tests/flower-cooler.test.ts tests/unit/engine/sunflower-flowers-entity-readiness.test.ts` — 37 pass, 0 fail.
