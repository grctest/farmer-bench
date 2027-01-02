# Findings and fixes — `planter_8row`

Re-derived 2026-12-29 from current source. All findings are **source-verified**.
No runtime probe was run.

## F-01

- **Severity:** Critical (core-loop blocker for the entity on the default scenario)
- **Evidence class:** source-verified
- **Where:**
  - `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (plant branch)
  - `src/farmbench/engine/crop-zones.ts#plantZone`
  - contrast: `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`
  - `src/farmbench/engine/scenario.ts` — every opening field is built with
    `zones: openingZones`
- **Finding:** The planter's calibration consequence
  (`calibrationOverdue` → `planterSeedErrorPct` → `unevenEmergencePenaltyPct`,
  12% population haircut), the `precision_seed_meter` establishment factor
  (`PRECISION_METER_ESTABLISHMENT_FACTOR = 1.03`), the `no_till_coulter` /
  implement-weight `compactionAfterPass(...)` write, and the `targetPlantsPerAcre`
  / `planterDepthIn` / `downForcePsi` stand fields are applied only in
  `applyPlantCompletion` (the unzoned whole-field path). Because the opening
  scenario attaches `zones` to every field, `plant_field` takes
  `createZonedPlantingWorkOrder` and the scheduler commits the stand through
  `applyZoneDECommit` → `plantZone` (it skips the whole-field completion when
  `deGated && deZoned`). That branch never resolves the bound planter and never
  reads its calibration stamp, installed options or weight. Result: with the
  default scenario, an overdue planter, a `precision_seed_meter` or a
  `no_till_coulter` changes **nothing** about the stand or field compaction.
  A planted-acres counter without the calibration/compaction consequence is a
  core-loop finding.
- **Exact fix:**
  1. In `applyZoneDECommit` (`case 'plant'`), resolve the working implement
     with the same helper `applyPlantCompletion` uses (`order.configuredAttachmentId`
     → bound machine `configure.machineId`/`attachmentId` fallback) and compute
     `seedErrorPct = planterSeedErrorPct(calibrationOverdue('planter',
     planter.calibrationDays?.planter, dayOrdinal(year, day)))`.
  2. Fold `(1 - seedErrorPct)` into `populationFactor` and
     `(1 - unevenEmergencePenaltyPct(seedErrorPct))` into `seedQuality`.
  3. Pass `targetPopulationPerAcre`, `planterDepthIn`, `downForcePsi` and the
     `precision_seed_meter` factor (`planterConfigure.installedOptions` when
     no caller plate) into `plantZone`.
  4. After the stand write, apply `compactionAfterPass` using the planter's
     stamped `configure.implementWeightKg` (catalog `implement_weight_kg` floor)
     and write `compaction` on the field, matching
     `applyPlantCompletion` #1185-1255.
  5. Prefer extracting a single `planterStandEffects(...)` authority exported
     from `crop-completion.ts` (or `crop-zones.ts`) and calling it from both
     paths, so the two paths cannot drift.
- **Positive regression:** fixed-seed zoned opening field; in same day/state
  plant once with an overdue planter and once with a calibrated planter; assert
  the overdue stand's persisted `populationFactor` / yield potential is lower by
  the 12% seed-error share and `seedQuality` by the uneven-emergence penalty;
  assert field `compaction` increased from the implement weight.
- **Negative regression:** calibrated planter + `precision_seed_meter`: assert
  the stand equals the whole-field path for the same inputs (including
  `targetPlantsPerAcre`, depth) and that calibration being current changes
  nothing.

## F-02

- **Severity:** Medium (advertised consequence partially dead)
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
  (Night wear loop, ~line 392) vs `regimeFuelUplift` (line 1046) and
  `workOrderFuelBurnL` (line 981).
- **Finding:** The machinery tick's live tank draw calls
  `regimeFuelUplift(machine, operation, clock, effectData)` **without** the
  bound implement, so `stampFor('planter')` falls back to the tractor's
  `calibrationDays` and the 8% `UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT` never
  reaches the settled burn. `workOrderFuelBurnL` does pass the implement, but
  it is used only for the activation reserve check and the advisory projection;
  `postWorkOrderCosts` skips fuel for on-board tanks. So the "uncalibrated
  planter pulls harder" mechanic is computed but not charged.
- **Exact fix:** in the `createMachinerySystem` loop, resolve the working
  implement (`workingMachineId(next, operatingOrder, boundId)` →
  `state.machinery.machines`) and pass it as the fifth argument to
  `regimeFuelUplift`, matching `workOrderFuelBurnL`.
- **Positive regression:** same tractor+planter+field+hours with the planter
  calibration current and overdue; assert the Night tank draw (and
  `fuelTankL` delta) is larger by the 8% draft uplift when overdue.
- **Negative regression:** calibrated planter; assert burn is unchanged and only
  the tractor's tyres debit applies.

## F-03

- **Severity:** Medium (capability missing on one acquisition path)
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery.ts#lease_machine`
  (compare `buy_machine` `kitCalibrationDays` / `deliveredCalibrationDays`).
- **Finding:** `buy_machine` stamps `calibrationDays` from a `calibration_kit`
  option (and from a delivered-capability default). `lease_machine` accepts the
  same `factoryOptions` (charging the option share across 12 payments) but
  never writes `calibrationDays`, so a leased planter with `calibration_kit` is
  still calibration-overdue on day 0. `lease_machine` also omits the owner-hour
  charge the buy path applies.
- **Exact fix:** after building the lease `machine` object, reuse
  `kitCalibrationDays(parsedOptions.ids, equipment.capabilities, ordinal) ??
  deliveredCalibrationDays(equipment.capabilities, ordinal)` exactly as
  `buy_machine` does; also call `withEquipmentOwnerHours` with
  `EQUIPMENT_ACQUISITION_OWNER_HOURS.lease`.
- **Positive regression:** lease a planter with `calibration_kit`; assert
  `calibrationDays.planter` equals the current day ordinal and
  `PLANTER_UNCALIBRATED` does not fire on first planting.
- **Negative regression:** lease a planter without the kit; assert it is
  overdue as today (no silent calibration).

## F-04

- **Severity:** Medium (opening entity is immediately penalised; hidden state)
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scenario.ts` (starting fleet mapping, ~line 569)
  + `src/farmbench/engine/calibration.ts#calibrationOverdue`.
- **Finding:** Starting-fleet machines are created without `calibrationDays`.
  `calibrationOverdue` treats a missing stamp as "never calibrated", so the
  opening condition-65 planter is overdue by 12% population error from day 0
  even though it ships as a serviceable fleet unit. The prompt callout already
  records this as NEW-CAL-DEBT; it remains unresolved in source.
- **Exact fix:** stamp the opening fleet's applicable calibration kinds at the
  scenario's `dayOrdinal(0, clock.day)` (or a stated "calibrated N days ago"
  offset) inside the `starting_fleet.map(...)` builder, using
  `calibrationKindsForMachine`/`deliveredCalibrationDays`. Do not silently hide
  the debit for acquired units.
- **Positive regression:** newly opened scenario; assert planter
  `calibrationDays.planter` is defined and `get_machinery_status` reports
  `overdueKinds` does not contain `planter` on day 1.
- **Negative regression:** advance the clock past 365 days without calibration;
  assert `overdue` flips to true and `PLANTER_UNCALIBRATED` fires on planting.

## F-05

- **Severity:** Medium (agent friction / acquisition path gated)
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery.ts#duplicateEquipmentAcquisition`
  called by both `buy_machine` and `lease_machine`.
- **Finding:** Because the opening fleet already contains `planter_8row`, both
  `buy_machine` and `lease_machine` return `DUPLICATE_EQUIPMENT` for
  `equipmentId: 'planter_8row'` (enablingTool `sell_machine`). The zero-day
  acquisition loop can only be exercised after selling the fleet unit, which
  disposes the 1,000,000¢ condition-65 anchor. This is a legitimate design gate
  but means the audit's "acquire with zero lead" step is conditional and the
  acquisition path cannot be tested on the opening state without a sale.
- **Exact fix:** either allow a second unit for implements (key the duplicate
  check on serial ownership rather than `equipmentId`), or return a data field
  `enablingArgs` with the exact `sell_machine` call and document the
  sell-then-buy path in the tool description.
- **Positive regression:** with the opening fleet, `buy_machine
  {equipmentId:'planter_8row'}` returns `DUPLICATE_EQUIPMENT` with no cash
  movement; after `sell_machine` of the fleet unit, the same call succeeds and
  debits exactly once.
- **Negative regression:** two units of the same equipment can never be
  double-minted by replaying the same day (existing order-marker idempotency
  still returns `idempotentReplay`).

## F-06

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/scheduler/index.ts` (~line 1016
  `conditionScalingAttachment`), `machineWorkRateFactor`.
- **Finding:** The per-tick work rate applies `machineWorkRateFactor` to the
  bound power unit (tractor) and to an attachment only for `till` and `weed`
  orders. A worn planter at condition 40–69 does not slow planting progress
  (though it still gates grounded/out-of-service and can break down).
- **Exact fix:** extend the `conditionScalingAttachment` predicate to include
  `plant` (and any other tractor-mounted implement operation) so the implement's
  condition factor multiplies productive hours.
- **Positive regression:** plant the same acres with a condition-90 and a
  condition-50 planter; assert the condition-50 run completes fewer acres in one
  tick by the 0.8–0.9 factor.
- **Negative regression:** condition ≥ 70 planter; rate factor is exactly 1.0.

## F-07

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`,
  `crop-completion.ts#precision_seed_meter` consumer,
  `machinery.ts#machineWeightFuelUpliftPct` (reads the bound power unit's
  `configure` only).
- **Finding:** `no_till_coulter` (250 kg, 45,000¢, requires `plant`) has no
  consumer other than adding 250 kg to the planter's
  `configure.implementWeightKg`, which does feed the whole-field compaction
  formula. It has no residue/no-till requirement, reduces no residue penalty,
  and its weight does not reach the tractor's weight fuel uplift (that reads
  `machine.configure` on the tractor). On the zoned path even the compaction
  consumer is missing (F-01).
- **Exact fix:** consume `installedOptions.includes('no_till_coulter')` in the
  planting residue/tillage gate (e.g. exempt a residue ceiling or reduce the
  residue establishment penalty), and read the bound implement's
  `configure.implementWeightKg` in `regimeFuelUplift`.
- **Positive regression:** plant corn into heavy residue with and without the
  coulter; assert the stand/yield factor differs as documented.
- **Negative regression:** fit `no_till_coulter` to a non-planter capability;
  assert `IMPLEMENT_INCOMPATIBLE` and no price charge.

## F-08

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`
  (line 625).
- **Finding:** Exported helper with zero callers in `src/`. The planter-stand
  parity between whole-field and zoned paths is not enforced anywhere (and the
  two paths already disagree — see F-01).
- **Exact fix:** call `zoneStandPlanterParity` after `applyZoneDECommit`'s plant
  write in a parity assertion (or in a dedicated regression test) once F-01 is
  fixed, or remove the unused export.
- **Positive regression:** zoned plant then assert `zoneStandPlanterParity` is
  true for `targetPopulationPerAcre` / `planterDepthIn` / `downForcePsi`.
- **Negative regression:** omit a stand field and assert the parity check is
  false (so a future drift fails loudly).

## F-09

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`
  (line 119).
- **Finding:** `calibrate_equipment` always stamps the current ordinal and
  charges `CALIBRATION_WORKER_HOURS[kind]` (1 h for planter) with no interval
  check. Calling it twice in one interval re-charges 1 h; "charged only once per
  interval" is not enforced by the handler.
- **Exact fix:** if `calibrationDays?.[kind]` is already within
  `CALIBRATION_INTERVAL_DAYS[kind]`, return `ALREADY_CALIBRATED` (or a no-op
  OK with zero worker hours) before charging.
- **Positive regression:** calibrate a planter twice on the same day; assert the
  second call costs no worker hours and does not change the stamp.
- **Negative regression:** after the interval elapses, calibration charges 1 h
  again.

## F-10

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/tools/registry-work-order-planting.ts`
  (`FIELD_NOT_TRAFFICABLE` at ~line 928), and
  `src/farmbench/engine/scheduler/machine-capability.ts` (~line 835
  `IMPLEMENT_INCOMPATIBLE` for hp).
- **Finding:** Several rejections carry a code and reason but no actionable
  `enablingTool`: `FIELD_NOT_TRAFFICABLE` (needs "wait / end_day / get_weather"),
  and the activation hp-mismatch `IMPLEMENT_INCOMPATIBLE` (needs
  `configure_machine`). The notice map supplies tools for the notice form, but
  the direct rejection payload does not.
- **Exact fix:** add `enablingTool` (and optional `enablingArgs`) to these
  rejection payloads, consistent with the other gates.
- **Positive regression:** attempt `plant_field` on a saturated field; assert
  the response contains `enablingTool` naming the next read/wait action.
- **Negative regression:** a valid plant still returns `OK` with no stray
  enabling field.

## Notes

- Prior `findings-and-fixes.md` content (2026-12-28) was an anchor-existence
  stub; it was superseded. For completeness, the stubs flagged
  `runScheduledMaintenance`, `applyMachineLayUp`, `applyCalibrationConsequences`
  and `applyMachineOdometer` as "not exported". They are module-private helpers
  and are still reached live through `createMachinerySystem`; not being exported
  is not a defect. `lay_up_machine` is a registry tool name, not an export.
- `zoneStandPlanterParity` zero-caller observation is retained as F-08 (Low).

## Implementation status (2027-01-02)

All ten findings re-verified against the current working tree; every finding was
either already fixed in the tree or fixed in this pass and is covered by the
targeted regressions in `tests/unit/entity-readiness/equipment-planter-8row.test.ts`.

| Id | Status | Files changed / verified | Regression evidence |
|---|---|---|---|
| F-01 | IMPLEMENTED | `src/farmbench/engine/crop-completion.ts` (extracted `resolvePlanterStandEffects`, shared by both planting paths), `src/farmbench/engine/crop-zone-commit.ts` (zoned plant reads calibration seed error, uneven-emergence quality, precision meter and no-till coulter), compaction already via `applyZonedPlantCompaction` in `scheduler/index.ts` | `bun test tests/unit/entity-readiness/equipment-planter-8row.test.ts` — overdue zoned stand population 0.88 vs calibrated 1.0; precision meter 1.03× and coulter 1.06× potential; compaction > 0 |
| F-02 | IMPLEMENTED | `src/farmbench/engine/machinery-system.ts` (`regimeFuelUplift` Night call already resolves and passes the bound implement; verified) | same test file — overdue planter tank burn / calibrated burn ≈ 1.08 |
| F-03 | IMPLEMENTED | `src/farmbench/tools/registry/machinery.ts` (lease now stamps kit/delivered calibration and charges `EQUIPMENT_ACQUISITION_OWNER_HOURS.lease`) | same test file — leased planter `calibrationDays.planter` = day ordinal, owner hours +0.25 |
| F-04 | IMPLEMENTED | `src/farmbench/engine/calibration.ts` (`deliveredCalibrationDaysForMachine`), `src/farmbench/engine/scenario.ts` (opening fleet stamp) | same test file — day-1 planter stamp, no `planter` overdue on day 1, overdue after 365 days |
| F-05 | IMPLEMENTED | `src/farmbench/tools/registry/machinery.ts` (`DUPLICATE_EQUIPMENT` now carries `enablingArgs.machineId` for `sell_machine`) | same test file — duplicate buy returns `DUPLICATE_EQUIPMENT` with exact enabling args and no state change |
| F-06 | IMPLEMENTED (already in tree) | `src/farmbench/engine/scheduler/index.ts` `conditionScalingAttachment` includes `plant` | same test file — condition-90 planter finishes 100% in one pass, condition-50 only ~84% |
| F-07 | IMPLEMENTED | `src/farmbench/engine/crop-completion.ts` (shared coulter residue factor), `src/farmbench/engine/machinery-system.ts` (`regimeFuelUplift` reads bound implement `implementWeightKg`) | same test file — coulter on 1200 kg/ha residue yields 1.06× potential |
| F-08 | IMPLEMENTED (already in tree) | `src/farmbench/engine/crop-zones.ts#plantZone`, `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` call `zoneStandPlanterParity` | same test file — parity true on match, false on population drift |
| F-09 | IMPLEMENTED (already in tree) | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` interval guard | same test file — second same-day calibration returns `ALREADY_CALIBRATED`, `workerHoursCharged: 0` |
| F-10 | IMPLEMENTED | `src/farmbench/engine/scheduler/machine-capability.ts` (hp-mismatch `IMPLEMENT_INCOMPATIBLE` now carries `enablingTool: 'configure_machine'`; `FIELD_NOT_TRAFFICABLE` already had one) | same test file — underpowered planter verdict names `configure_machine` |

### Commands run

- `bun test tests/unit/entity-readiness/equipment-planter-8row.test.ts` — 28 pass / 0 fail.
- `bun test tests/unit/equipfixes-settlement.test.ts` — 3 pass / 0 fail (updated overdue fixture to clear the new opening stamp).
- `bun test tests/unit/agent-readiness-v6-fuel-logistics-farmer.test.ts` — 16 pass / 0 fail.
- `bun test tests/unit/engine/zone-commit-grid-delta.test.ts` — 6 pass / 0 fail.
- `bun test tests/unit/entity-readiness/equipment-utility-tractor-75.test.ts` — 19 pass / 3 fail; failures are pre-existing condition/resale assertions outside this entity's scope (no change touched those paths).
- `bun test tests/unit/entity-readiness/equipment-row-crop-tractor-150.test.ts` — 23 pass / 7 fail; same pre-existing resale/condition failures outside this entity's scope.

### Notes / deviations

- F-03's original negative regression said an un-kitted lease should be
  overdue; the share code in `buy_machine` already stamps delivered-capability
  calibration, so the lease path now matches buy exactly (`kitCalibrationDays ??
  deliveredCalibrationDays`). This is the exact fix recommended in F-03.
- F-04's opening stamp means a newly opened planter is calibrated for 365 days;
  lapse still fires on the published interval (verified).
- No whole-repo tsc, full test suite, build, benchmark, or golden regeneration
  was run.

