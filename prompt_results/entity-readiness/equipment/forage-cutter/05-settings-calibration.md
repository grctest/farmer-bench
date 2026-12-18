# Stage 5: Settings and calibration — best and worst

**Stage verdict: Partially functional.** Evidence classes: **source-verified**. No runtime probe. See finding [FG-MOWER-SETTINGS](findings-and-fixes.md#fg-mower-settings-high) and [FG-WINDROW-WIDTH](findings-and-fixes.md#fg-windrow-width-low).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`, order 69) accepts `kind: mower`; `CALIBRATION_KINDS` includes `mower` with a 365-day interval. |
| Reachable | PASS | `calibrationKindsForMachine` maps `kind: 'mower'` → `['mower','tyres']`; laid-up and frozen days are explicit refusals. |
| Executed | PARTIAL | `applyCalibrationConsequences` calls `mowerCutQualityLossPct(machine.mowerSettings)` at Night, but no tool ever writes `mowerSettings`, so the loss is always 0 from any public path. |
| Effective | PARTIAL | Planter/sprayer/baler/mulcher consequence branches do change state; the mower branch cannot fire with a real tolerance breach because its input seam is unwritten. |
| Observable and recoverable | PARTIAL | `MOWER_UNCALIBRATED` notice appears at Night **after** the cut; no pre-cut disclosure of cutting height/conditioner/windrow setting or its projected loss exists. |
| Settled and durable | PASS | Calibration stamp is persisted in `machine.calibrationDays`; post-invoke invariants hold; no money is minted by calibration. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action & schema:** `calibrate_equipment {kind, machineId, workerId?, dry_run?}` (`src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, line 109). `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`) binds attachment/header but does not write mower settings.
- **Registration / availability:** both spread once into `machineryToolEntries` (registry/machinery.ts lines 1677 and 1944) → `TOOL_REGISTRY`; phase `M/A/E`.
- **Handler:** `calibrate_equipment` validates `kind` against `CALIBRATION_KINDS` (line 133), checks applicability via `calibrationKindsForMachine` (line 148, byKind mower → `['mower','tyres']` at line 92), refuses laid-up (line 166) and freezing days (line 192), charges worker hours through the labour path, and stamps `machine.calibrationDays[kind] = dayOrdinal(...)` (lines 277–284). It does **not** set `machine.mowerSettings`.
- **Engine constants / math:** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (line 39) and `#CALIBRATION_INTERVAL_DAYS` (line 76): planter 365, sprayer 180, combine 365, tyres 365, mower 365, baler 365, mulcher 365 — no bogus mower/planter/sprayer/combine interval. `MowerSettings` (line 98) declares `cuttingHeightMm`, `conditionerEngaged`, `windrowWidthM`; `MOWER_CUTTING_HEIGHT_TARGET_MM = 70`, `TOLERANCE_MM = 20`, `MOWER_MAX_QUALITY_LOSS_PCT = 8`; `mowerCutQualityLossPct` (line 118) reads only `cuttingHeightMm` and `conditionerEngaged`.
- **Night caller:** `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (line 1215) runs from `createMachinerySystem` (line 665). Mower branch at lines 1367–1405 calls `mowerCutQualityLossPct(machine.mowerSettings)`, deducts the result from the active windrow's `qualityPct` and posts a `MOWER_UNCALIBRATED` notice.
- **Persisted state / invariants:** `machine.calibrationDays`, `machine.mowerSettings` (declared via module augmentation at calibration.ts line 104), `extendedSystems.forage.fields[].qualityPct`. Post-invoke `assertStateInvariants`.
- **Observation / alert:** no pre-cut mower-setting projection in `buildObservation` or machine status; only the nightly notice after the cut.
- **Ledger / NAV:** calibration consumes worker hours (pay accrual), no cash/repairs line; quality loss changes forage lot value at bale (stage 10).

## Entity-specific checks

- `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` do **not** invent a bogus mower interval: mower is a real kind at 365 days; planter/sprayer/combine/tyres match the prompt's expected 365/180/365/365.
- **Broken:** a whole-source search shows `mowerSettings` has no writer (`calibration.ts` declaration + `machinery-system.ts` read only) and `windrowWidthM` has no consumer at all. Consequently `mowerCutQualityLossPct(undefined)` returns 0, so the mower branch can never deduct quality or fire a non-zero `MOWER_UNCALIBRATED` loss from any public action. A genuine tolerance breach is therefore unachievable and undisclosed before acreage is cut; the only observable consequence would be a post-cut quality loss that cannot actually occur.
- Baler/mulcher calibration consequences do change persisted state (machinery-system.ts lines 1406–1443), so the calibration subsystem itself is live — the gap is specific to the mower's setting seam.

## Findings

- **FG-MOWER-SETTINGS (High)** — mower setting consequence is unreachable and not disclosed before cutting.
- **FG-WINDROW-WIDTH (Low)** — declared `windrowWidthM` has no consumer.
- Back to the [pack index](README.md).
