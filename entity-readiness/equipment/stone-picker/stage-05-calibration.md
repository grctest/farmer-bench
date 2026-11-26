# Stage 5 — Settings, calibration and tolerance

**Status: Fully functional for the scoped claim (no fake picker interval).** A stone
picker has no planter/sprayer/combine calibration and the code does not invent one.
The only calibration channel that touches a picker pass is the generic tyre debit,
which is a real fuel-burn consequence.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `CALIBRATION_KINDS` = planter/sprayer/combine/tyres only | source-verified | `engine/calibration.ts:35-40`; `CALIBRATION_INTERVAL_DAYS` 365/180/365/365 at 56-63 | pass — no `stone_picker` kind |
| No fake overdue interval for a picker | source-verified | `calibrationOverdue` only called for the four kinds (`machinery-system.ts:471-478`, `643-713`); `get_machinery_status` reports only `machine.calibrationDays` map (`machinery.ts:288`) | pass |
| Screen size / depth settings checked where exposed | source-verified | no picker screen/depth setting exists; `configure_machine` validates `tyrePressureKpa` against `MACHINE_PHYSICS_BOUNDS` (`machinery-configure.ts:297-313`), `implementWeightKg`/`ballastKg` (249-296) | pass (tyre/weight only) |
| `applyCalibrationConsequences` moves real state for a genuine breach | source-verified | `machinery-system.ts:620-716` posts a real `crop_protection` waste debit for overdue sprayer, emits planter/tyre notices; `regimeFuelUplift` 464-490 applies tyre uplift to burn | pass for sprayer/tyres; planter effect is notice-only at this site |
| Bad setting disclosed before field worked | source-verified | `calibrate_equipment` stamps `calibrationDays[kind]` and returns `nextDueDay/YearIndex` (`machinery-logistics.ts:143-175`); `get_machinery_status` exposes `calibrationDays` (`machinery.ts:288`) | pass (tyre debit disclosed after stamping, not pre-work for a never-calibrated machine) |

## Full trace

- **Public tool/action + exact schema.** `calibrate_equipment` (action `calibrate`,
  phase `M/A/E`; schema keys `machineId`, `kind`, `workerId`), `configure_machine`
  for `tyrePressureKpa`/`implementWeightKg`. `kind` is restricted by
  `CALIBRATION_KINDS` (`machinery-logistics.ts:76-90`).
- **Registration/availability.** `calibrateToolEntry` in `machineryToolEntries`
  (`machinery.ts:841`); `configureMachineToolEntry` at `machinery.ts:679`; one registry
  entry each (`registry.ts:169`).
- **Handler.** `calibrate_equipment.invoke` stamps the ordinal on the machine and
  accrues worker hours through `updateWorkerDay`; `nextDueOrdinal` uses
  `CALIBRATION_INTERVAL_DAYS[kind]`.
- **Engine mutation.** `machine.calibrationDays[kind]` persisted; tyre debit changes
  burn via `calibrationFuelUpliftPct` (`calibration.ts:257-269`) consumed by
  `regimeFuelUplift` (`machinery-system.ts:464-490`).
- **Scheduler/Night caller.** `applyCalibrationConsequences` runs every machinery
  tick (`machinery-system.ts:297`); combine-loss pass at 298; tyre fuel uplift applied
  in the same tick's burn (192-203).
- **Persisted state + invariants.** `MachineState.calibrationDays` is an optional
  seam; absent means "never calibrated" → `calibrationOverdue` returns true
  (`calibration.ts:215-217`), but a picker never enters the fuel regime until refuel,
  and `applyCalibrationConsequences` skips machines with no `calibrationDays`
  (`machinery-system.ts:640`).
- **Observation/alert.** `CALIBRATION_STATUS` notice when the seam exists
  (`machinery-system.ts:334-353`); `TYRES_UNCALIBRATED` notice per active order
  (`machinery-system.ts:703-713`); no bruise-risk notice (see stage 10).
- **Ledger/NAV settlement.** sprayer waste posts `crop_protection` debit / `cash`
  credit (`machinery-system.ts:660-677`); calibration itself has no cash price.
  NAV unaffected directly; extra fuel burn debits `fuel` on progress.
- **Exact source symbols.** `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`, `#calibrationFuelUpliftPct`; `engine/machinery-system.ts#applyCalibrationConsequences`, `#regimeFuelUplift`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`.
- **Evidence class.** source-verified; no runtime probe.
