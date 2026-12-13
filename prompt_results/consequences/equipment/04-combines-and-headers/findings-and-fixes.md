# Findings and fixes

Severity-ranked. Source-verified unless marked. Runtime at seeds 1/2/3 and
365/730 days: **not re-probed**.

## Resolved since prior audit

Prior run in this folder is historical only; re-adjudicated against current
source.

| Prior id | Prior claim | Current adjudication | Evidence |
|---|---|---|---|
| FB-EQ04-01 | Opening combine lacks a grain-tank stamp (if so claimed) | **Still open** (P4-01) | [[src/farmbench/engine/scenario.ts#buildStartingState]] stamps fuel capacity only |
| FB-EQ04-02 | Rock trap cannot be engaged | **Still open** (P4-03) | no writer of `rockTrap.engaged` or `effectData.rockTrapEngaged` |
| FB-EQ04-03 | Grain-path cleanout not wired | **Still open** (P4-04) | `recordGrainPathCleanout` has no caller; mint omits `grainPathCleanoutMet` |
| Shared service full-heal | Night service restores condition | **Still open** (P4-06) | `runScheduledMaintenance` |

(If the prior run used different ids, the re-adjudication is by claim, not id;
prior text is not proof.)

---

## P4-01 (High) — The opening combine has no grain-tank seam

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/scenario.ts#buildStartingState]] (machines built from `starting_fleet` with fuel capacity only);
  catalog `equipment.json` `combine_class7.grain_tank_bu = 350`;
  consumers [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]]
  (`GRAIN_TANK_FULL`) and [[src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry]].
- **Cause:** `grainTankCapacityBu`/`grainTankBu` are stamped only by `buy_machine`/`lease_machine`, not at scenario build.
- **Consequence:** for `combine_class7` the tank-full gate never fires and `unload_grain` refuses with "machine has no grain tank"; harvest lots are minted straight into inventory, so the documented tank/unload/shared-hauling chain is inert at baseline.
- **Exact fix:** stamp `grainTankCapacityBu: equipment.grain_tank_bu` and `grainTankBu: 0` in `buildStartingState` for every starting machine with a catalog grain tank.
- **Positive regression:** opening combine shows 350 bu capacity, fills to 350, blocks activation with `GRAIN_TANK_FULL`, and `unload_grain` moves grain into a bin.
- **Negative regression:** a non-combine implement with null `grain_tank_bu` gets no tank seam.

## P4-02 (Medium) — Tank counter is capped while the full lot is minted, so excess grain cannot be unloaded

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]]
  (`grainTankBu: min(capacity, current + tankBushels)`);
  [[src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry]]
  (`requested > held` refused; `targetBu = min(requested, onboardBu)`).
- **Cause:** a 40-acre harvest mints thousands of bushels but the tank counter stops at 350/420; `unload_grain` can move at most the counter.
- **Consequence:** after one unload the remainder is stranded as an onboard lot (`storageStructureId` undefined) that `unload_grain` cannot move; non-`bu` lots (oilseed in pounds) are never matched by `isOnboardLot` and return `NO_GRAIN_TO_UNLOAD`.
- **Exact fix:** either mint only the tank-held share at harvest and unload the rest on the next pass, or let `unload_grain` move the full onboard lot (and convert units via test weight) while the tank counter is only an activation gate.
- **Positive regression:** harvest 7,200 bu; repeated `unload_grain` can move all 7,200 into bins; tank counter reaches 0.
- **Negative regression:** bin capacity still refuses overfill; partial unload keeps the remainder lineage and no duplicate grain.

## P4-03 (Medium) — Rock trap cannot be engaged and its damage state is never written

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]]
  (`rockTrapEngaged` resolution); no writer of `machine.rockTrap` or
  `effectData.rockTrapEngaged` in `src/farmbench/tools/**`; `RockTrapState` in
  [[src/farmbench/engine/state/land-state.ts]].
- **Cause:** the mitigation has no public action and the opening fleet has no engaged trap.
- **Consequence:** any harvest with `stoneLoad > 0` pays the 25,000c rock-ingestion repair (plus 2-day downtime) and the probabilistic stone-damage repair/condition loss. Stone picking is the only mitigation.
- **Exact fix:** stamp `rockTrap.engaged` on the combine (opening or via `configure_machine`), persist `lastDamageYearIndex`/`damageCostCents` on a strike, and surface the trap state in status.
- **Positive regression:** with the trap engaged, a stony harvest posts no ingestion repair and no downtime, and a strike updates the trap damage record.
- **Negative regression:** disengaging the trap restores the bill; a caller boolean cannot engage it unless it is a persisted machine field.

## P4-04 (Medium) — Grain-path cleanout gate has no writer or harvest caller

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/harvest.ts#recordGrainPathCleanout]]
  (no caller), [[src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor]]
  (no caller), [[src/farmbench/engine/harvest.ts#harvestToInventory]]
  (`grainPathCleanoutMet === false` drops the programme claim).
- **Cause:** the harvest mint never passes `grainPathCleanoutMet`, so the documented specialty cleanout requirement cannot be enforced or satisfied.
- **Exact fix:** add a cleanout recording action, call `grainPathCleanoutMetFor` at harvest for programme lots, and pass the verdict into `harvestToInventory`.
- **Positive regression:** a programme lot without a valid cleanout settles conventional; after a recorded cleanout it keeps the programme.
- **Negative regression:** a conventional lot is unaffected; a replay keeps the fuller cleanout record.

## P4-05 (Low) — Scheduler combine-loss adapter is unused

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/harvest.ts#combineLossAppliedOnOrder]] has no caller.
- **Exact fix:** delete it or use it in activation.
- **Positive regression:** activation refuses a second loss application on the same order.
- **Negative regression:** removing it changes no seeded outcome.

## P4-06 (Medium) — Combine/header service is a flat-fee full-condition heal

- **Evidence:** source-verified (shared F1).
- **Location:** `runScheduledMaintenance` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]].
- **Exact fix:** bounded service gain priced through `repairQuoteCents`; do not clear an active repair's downtime.
- **Positive regression:** overdue header services once with a bounded gain and clock reset.
- **Negative regression:** service cannot take condition 40 → 100 below the repair quote.

## P4-07 (Medium) — Overdue combine calibration is priced but never announced

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]
  `applyCalibrationConsequences` has spray/plant/irrigation/till/mow/bale/tyre
  branches but no combine branch; base rotor loss is applied in
  [[src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion]].
- **Exact fix:** emit a `COMBINE_UNCALIBRATED` notice naming `calibrate_equipment` when the harvest settlement charges the base rotor loss.
- **Positive regression:** overdue combine harvest emits the notice with the loss.
- **Negative regression:** after calibration no notice and no base loss.

## P4-08 (Low) — Machine spill seam is unreachable

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/machinery.ts#recordMachineSpill]] (no caller).
- **Exact fix / regressions:** see audit 01 F3; a combine/header fuel or hydraulic release needs a real trigger and a containment action.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 1 | P4-01 |
| Medium | 5 | P4-02, P4-03, P4-04, P4-06, P4-07 |
| Low | 2 | P4-05, P4-08 |
