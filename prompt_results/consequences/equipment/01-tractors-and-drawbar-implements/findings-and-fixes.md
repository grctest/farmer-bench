# Findings and fixes

Severity-ranked. Every claim is **source-verified** unless marked. Runtime
behavior at seeds 1/2/3 and 365/730 days is **not re-probed**.

## Resolved since prior audit

Prior `prompt_results/` text is historical only and was not used as proof of
current reachability. Re-adjudicated against current source:

| Prior id | Prior claim | Current adjudication | Current evidence |
|---|---|---|---|
| FB-EQ01-01 | Scheduled maintenance fully restores condition at a flat quote | **Still open** (now F1) | `runScheduledMaintenance` in [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]; [[src/farmbench/engine/machinery.ts#machineMaintenanceCostCents]] |
| FB-EQ01-02 | Uncalibrated till/tyre fuel uplift without the matching notice | **Partially resolved.** The `continue` guard now exempts `plant`, `till`, `bale_forage`, `bale_straw`, so tyre and cultivator-depth notices fire on till orders. Still open for `spray` and other non-exempt operations with no `calibrationDays` (now F12). | `applyCalibrationConsequences` vs `regimeFuelUplift` in machinery-system |
| FB-EQ01-03 | Automatic lay-up ignores `layUpRequested` and charges per machine | **Still open**, extended with no cash check and repeat charge after draw-out (F5) | [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] (`applyMachineLayUp`) |
| FB-EQ01-04 | Winterisation gate never enabled in the live system | **Still open** (F10) | [[src/farmbench/engine/systems.ts#createStandardSystems]] passes only `{ equipment }`; [[src/farmbench/engine/calibration.ts#machineWinterisationDue]] |
| FB-EQ01-05 | Dead neglect helper | **Still open** (F11) | [[src/farmbench/engine/machinery.ts#machineryNeglectUpliftPct]] has no caller; the live path uses `machineryNeglectUpliftWithLedger` |

---

## F1 (High) — Routine maintenance is a flat-fee full overhaul that bypasses repair downtime

- **Evidence:** source-verified.
- **Location:** `runScheduledMaintenance` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]];
  [[src/farmbench/engine/machinery.ts#machineMaintenanceCostCents]];
  [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]]
  (`schedule_maintenance`).
- **Cause:** the service branch builds
  `{ ...repairMachine(machine, 100 - machine.condition, 0).machine, outOfService: false, lastServiceEngineHours, odometerKm: 0, maintenanceScheduled: false }`.
  It is reached automatically at Night whenever `machineServiceOverdue` is true
  (100 engine hours **or** 500 km; 500 km is only 50 field hours at the 10 km/h
  odometer seam) or when `schedule_maintenance` stamped the request. The only
  gate on the request is that service is already due.
- **Consequence:** wear, mud damage and breakdown downtime are erased for
  `2% of value + 12_000c`, with no parts delay and no `readyTick` wait. This
  undercuts `repair_machine`, whose quote scales with the condition gain.
- **Exact fix:** in `runScheduledMaintenance`, stop passing `100 - condition`.
  Either (a) restore a bounded service floor
  (`Math.min(100, machine.condition + 15)`) and price the gain through
  `repairQuoteCents(fullConditionValueCents(machine), gain, false)`, or
  (b) keep the clocks reset but leave condition untouched and do not clear
  `outOfService`/`readyTick` for a machine with an active repair job.
- **Positive regression:** machine at condition 40 with overdue hours; Night
  service posts exactly the published fee, condition rises only to the bounded
  floor, clocks reset, one `repairs`/cash posting.
- **Negative regression:** attempt to take condition 40 → 100 through service
  while the repair quote is larger; assert it cannot; assert a second service in
  the same day posts nothing.

## F2 (High) — `clean_implement` is unregistered and its fouling consequence has no caller

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry]];
  helpers [[src/farmbench/tools/registry/machinery-logistics.ts#implementFoulingPct]],
  [[src/farmbench/tools/registry/machinery-logistics.ts#implementCleaningGate]],
  [[src/farmbench/tools/registry/machinery-logistics.ts#foulingFuelUpliftPct]],
  [[src/farmbench/tools/registry/machinery-logistics.ts#foulingWearUpliftPct]];
  registration list [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]].
- **Cause:** no import of `cleanImplementToolEntry` anywhere under
  `src/farmbench`; no caller of the fouling helpers outside their own file.
  `lat.md/machinery-labor.md` states fouling "refuses at 0.5 until paid cleanout".
- **Consequence:** there is no refusal, no fuel/wear uplift, and no reachable
  cleanout; the paid action is not even exposed. Residue history is not
  preserved because nothing is written.
- **Exact fix:** register `cleanImplementToolEntry` in `machineryToolEntries`;
  call `implementCleaningGate` at till/plant settlement (activation or
  completion) and fold `foulingFuelUpliftPct`/`foulingWearUpliftPct` into
  `regimeFuelUplift` and `wearFactor`; add a once-key or a same-day guard so a
  repeated cleanout cannot double-charge.
- **Positive regression:** implement with no cleanout stamp is refused at ≥0.5
  fouling; after `clean_implement` (2,500c posted once) it works with zero
  uplift; `lastCleanoutDay` persists.
- **Negative regression:** a second `clean_implement` in the same day does not
  post a second 2,500c; fouling does not fall without a paid action.

## F3 (High) — Machine spill seam is unreachable: no writer creates `MachineState.spill`

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/machinery.ts#recordMachineSpill]]
  (no caller), [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]
  (`settleMachineSpills` consumer).
- **Cause:** the public `record_spill`/`contain_spill` tools
  ([[src/farmbench/tools/registry/operations.ts]]) operate on
  `extendedSystems.waste.spills`, a different record. Nothing calls
  `recordMachineSpill`, `containMachineSpill` or `cleanMachineSpill`.
- **Consequence:** the advertised containment quote, cleanup cost, spread share
  and idempotent history can never occur. This is not a silent helper: the
  consumer (`settleMachineSpills`) is live, but its input is dead.
- **Exact fix:** wire a real trigger (e.g. a hydraulic/fuel release on breakdown
  or a `report_machine_spill` tool) to `recordMachineSpill`, and expose
  `containMachineSpill` as a paid action. Or delete the seam and the lat claim.
- **Positive regression:** create a spill through the public trigger; assert the
  alert notice, cleanup quote (`3,600 + 15×L`), one `losses`/cash posting, and
  `cleaned: true` history.
- **Negative regression:** a replayed Night does not re-post the cleanup; a
  contained spill has spread share 0.25 and a cleaned one 0.

## F4 (Medium) — On-board fuel contamination is never stamped

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/machinery.ts#stampMachineFuelQuality]]
  (no caller); reader [[src/farmbench/engine/machinery.ts#fuelQualityUpliftPct]]
  used by `regimeFuelUplift` and `wearFactor`.
- **Cause:** `refuel` stamps `winterDiesel` from the drawn lot grade but never
  writes `fuelContaminationPct`; no other path writes it.
- **Consequence:** bad fuel can never raise burn, wear or quote; the
  contamination consequence is a dead branch.
- **Exact fix:** in the yard refuel path, call `stampMachineFuelQuality` with the
  drawn lots' grade and worst contamination share, and let the lot exit gate
  remain the lot-side authority.
- **Positive regression:** refuel from a contaminated lot; assert
  `fuelContaminationPct > 0`, burn uplift `= pct/100 × 0.10`, and a higher wear
  factor.
- **Negative regression:** clean diesel leaves the stamp at 0 and burn unchanged;
  a caller `grade` label cannot set contamination.

## F5 (Medium) — Automatic Night lay-up posts without a cash check and re-charges after a free draw-out

- **Evidence:** source-verified.
- **Location:** `applyMachineLayUp` in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]];
  [[src/farmbench/tools/registry/machinery-logistics.ts#drawMachineFromLayupToolEntry]].
- **Cause:** the automatic branch (`const automatic = true`) lays up every idle,
  serviceable machine in freezing season and posts 8,500c through `applyEffects`
  with no `cashCents` check. `draw_machine_from_layup` clears `laidUp`,
  `layUpYearIndex`, `layUpThroughYearIndex` and the shed id for free, so the next
  Night re-stamps and re-posts.
- **Consequence:** an unbudgeted charge on the opening Night (10 machines =
  85,000c), potential negative cash, and an 8,500c-per-Night loop for any machine
  drawn out for winter work. The paid `unlay_machine` (also 8,500c) is dominated
  by the free draw.
- **Exact fix:** add a per-(machine, crop-year) once-key or keep a
  `layUpPaidYearIndex` stamp that draw-out does not clear; check
  `state.finance.cashCents` before posting and emit `MAINTENANCE_DEFERRED`-style
  refusal; reconcile `draw_machine_from_layup` with `unlay_machine` (one paid
  authority).
- **Positive regression:** one lay-up per machine per winter posts 8,500c once;
  draw-out then re-lay posts nothing.
- **Negative regression:** with cash below 8,500c the Night pass posts nothing
  and emits a deferral notice; cash never goes negative from lay-up.

## F6 (Medium) — Deep-rip relief does not require a subsoiler

- **Evidence:** source-verified.
- **Location:** deep-till effect creation in
  [[src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder]];
  relief settlement in
  [[src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion]];
  capability check in
  [[src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict]].
- **Cause:** `deep_till` is accepted for any bound implement whose catalog
  capability is `till`; the effect is validated only against global depth/
  spacing bounds (5–60 cm, 15–120 cm). The subsoiler is not required, and the
  chisel plow (3.7 m) or field cultivator (4.6 m) can deliver the same
  deep-compaction relief at higher capacity than the subsoiler's 3 m / 5 kph.
- **Consequence:** the subsoiler is economically dominated for deep tillage, and
  a shallow implement can claim subsoil relief.
- **Exact fix:** gate `deep_till` on the bound implement's catalog kind/id (e.g.
  require `equipmentId === 'subsoiler'` or a published max working depth per
  implement), or publish per-implement depth limits and refuse beyond them.
- **Positive regression:** a subsoiler can create a 45 cm deep-rip and relieves
  deep compaction.
- **Negative regression:** a field cultivator or chisel plow is refused for
  `deepDepthCm: 45`, or its relief is bounded to its published depth.

## F7 (Low) — Free draw-out duplicates the paid unlay action

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/tools/registry/machinery-logistics.ts#unLayUpToolEntry]]
  (8,500c) vs [[src/farmbench/tools/registry/machinery-logistics.ts#drawMachineFromLayupToolEntry]]
  (free).
- **Exact fix:** make one authority paid (or make draw-out require a reason
  that is also charged), and document the distinction.
- **Positive regression:** the surviving paid action clears every lay-up stamp.
- **Negative regression:** the free action cannot clear stamps without the
  documented condition.

## F8 (Low) — Spill/fire observation helpers are not wired into status

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/machinery.ts#machineSpillObservation]],
  [[src/farmbench/engine/machinery.ts#machineFireObservation]] (no callers);
  [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] status row
  omits `spill`, `lastFireEventId`, `fuelContaminationPct`.
- **Exact fix:** include those fields (or the observation helpers) in
  `get_machinery_status` output.
- **Positive regression:** an active spill/fire is visible with kind, litres,
  containment and alert code in status.
- **Negative regression:** a cleared spill shows `cleaned: true` history and no
  alert.

## F9 (Low) — Deferred-upkeep asset haircut is never applied to NAV

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/upkeep.ts#assetDebtHaircutPct]] (only
  exported, no internal consumer); NAV in
  [[src/farmbench/engine/scoring.ts#computeNav]] sums `resaleValueCents` with no
  upkeep adjustment.
- **Cause:** `lat.md/machinery-labor.md` describes a haircut of machinery value
  from deferred debt.
- **Exact fix:** apply the haircut to the machinery (and other asset) buckets in
  `collectRawSums`/`assembleNav`, or remove the claim from `lat.md`.
- **Positive regression:** deferring a machinery upkeep item lowers the NAV
  machinery bucket by the published haircut and keeps the cash accrual.
- **Negative regression:** completing the item restores the bucket and stops the
  accrual.

## F10 (Low) — Winterisation readiness gate is never enabled

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/systems.ts#createStandardSystems]] passes
  only `{ equipment }`; `machineWinterisationGateEnabled` defaults off in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]];
  [[src/farmbench/engine/calibration.ts#machineWinterisationDue]].
- **Exact fix:** pass the flag in the live assembly, or delete the option and the
  lat claim.
- **Positive regression:** a freezing day with unwinterised machines emits the
  readiness advisory.
- **Negative regression:** winterised or laid-up machines emit none.

## F11 (Low) — Dead neglect helper

- **Evidence:** source-verified.
- **Location:** [[src/farmbench/engine/machinery.ts#machineryNeglectUpliftPct]]
  has no caller; the live tick uses `machineryNeglectUpliftWithLedger`.
- **Exact fix:** delete it or route the live caller through it.
- **Positive regression:** breakdown probability reflects ledger debt points.
- **Negative regression:** deleting it does not change seeded breakdown draws.

## F12 (Medium) — Calibration notices still skipped for non-exempt operations with no stamp

- **Evidence:** source-verified.
- **Location:** `applyCalibrationConsequences` guard in
  [[src/farmbench/engine/machinery-system.ts#createMachinerySystem]] versus
  `regimeFuelUplift`.
- **Cause:** the guard `machine.calibrationDays === undefined && operation not in
  {plant, till, bale_forage, bale_straw}` `continue`s. A spray order with a
  never-calibrated sprayer therefore pays the sprayer fuel uplift and skips the
  over-application waste + `SPRAYER_UNCALIBRATED` notice.
- **Exact fix:** move the sprayer/tyre notice branches before the guard, or drop
  the guard and let each branch test its own preconditions.
- **Positive regression:** spray with no calibration stamp posts over-application
  waste and emits `SPRAYER_UNCALIBRATED`.
- **Negative regression:** after `calibrate_equipment {kind:'sprayer'}` the
  uplift and notice are both zero/absent.

---

## Severity counts

| Severity | Count | Ids |
|---|---|---|
| High | 3 | F1, F2, F3 |
| Medium | 4 | F4, F5, F6, F12 |
| Low | 5 | F7, F8, F9, F10, F11 |
