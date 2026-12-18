# Stage 5 — Settings and calibration: best and worst

**Stage verdict: Partially functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| No bogus planter/sprayer/combine interval for a weeder | Pass | `CALIBRATION_KINDS` has no `weeder` kind; `CALIBRATION_INTERVAL_DAYS` = planter 365, sprayer 180, combine 365, tyres 365 (`engine/calibration.ts` lines 39–83). `applyCalibrationConsequences` never applies those to `weed` orders (`machinery-system.ts` line 1215) | source-verified |
| Calibrate tool requires catalog-applicable kind | Pass | `calibrateToolEntry.invoke` checks `CALIBRATION_KINDS.includes(kind)` and `calibrationKindsForMachine` (`tools/registry/machinery-logistics.ts` lines 133–158) | source-verified |
| Working depth / tine spacing / tyre pressure checked where exposed | **Partial** | `calibrationKindsForMachine` maps `byKind.tillage = ['cultivator_depth']` but has **no `weeder` key and no `mechanical_weeder` byId key** (`machinery-logistics.ts` lines 84–103); `applyCalibrationConsequences` fires the depth notice only on `order.operation === 'till'` (line 1356), never `'weed'` | source-verified |
| Genuine tolerance breach changes state | Pass (for covered kinds) | Overdue sprayer posts over-application waste debit and stamps `overapplyPct`/`overlapPct` onto order effect (`machinery-system.ts` lines 1257–1311, 1462–1477); planter overdue emits population-error notice; `applyCalibrationConsequences` runs on every tick (line 665) | source-verified |
| Mis-set depth disclosed before acreage worked | **Partial** | Depth gauge notice is emitted at the Night calibration pass after `till` work, not at weeder order creation; no `weed` equivalent exists | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `calibrate_equipment` (`tools/registry/machinery-logistics.ts#calibrateToolEntry`, order 69, domain `machinery`, phase `M/A/E`) hand-written closed schema requires `kind` (enum `CALIBRATION_KINDS`), optional `machineId`, `workerId`; consumer hours from `CALIBRATION_WORKER_HOURS`.
- **Registration/availability predicate.** Spread into `machineryToolEntries` (`tools/registry/machinery.ts` line 1944), one registry entry; `availableToolsForState` phase `M/A/E`.
- **Handler.** `calibrateToolEntry.invoke`: validates kind, resolves catalog applicability, refuses a laid-up machine or freezing day, stamps `machine.calibrationDays[kind]`, accrues worker pay through the labor seam — no separate cash line (`machinery-labor.md` cross-cutting note).
- **Engine mutation.** `calibrationDays` stamp; `applyCalibrationConsequences` reads it each tick via `calibrationOverdue(kind, stamp, now)`.
- **Scheduler/Night caller.** `createMachinerySystem` calls `applyCalibrationConsequences(next, clock, seed)` on **every phase** (`machinery-system.ts` line 665), before the Night-only lay-up/cold passes.
- **Persisted state & invariants.** `machine.calibrationDays`, `machine.mowerSettings`, `field.pivotUniformityPct`, `workOrders[].effectData` (spray efficacy stamps). Invariants bound calibration stamps through the machine-state helpers.
- **Observation/alert.** `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `CULTIVATOR_DEPTH_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices name `calibrate_equipment` with the applicable kind. No weeder-specific notice exists.
- **Ledger/NAV settlement.** Sprayer waste posts `crop_protection`/`cash`; calibration itself charges worker pay only; no NAV write from calibration stamp.
- **Exact source symbols.** `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`, `#calibrationOverdue`, `#cultivatorDepthFuelUpliftPct`; `machinery-system.ts#applyCalibrationConsequences`; `machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine`.

## Findings for this stage

**MW-NO-WEEDER-CALIBRATION (Medium, open)** — see [findings-and-fixes.md](findings-and-fixes.md).

Back to [index](README.md).
