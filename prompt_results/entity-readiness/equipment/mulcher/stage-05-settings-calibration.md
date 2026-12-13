# Stage 5: Settings, calibration: best and worst

Verdict: **Partial**. No fake overdue calibration is manufactured, but the mulcher calibration kind's residue debit has no settlement consumer.

Trace: `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:112`)
→ `calibrationKindsForMachine` (`machinery-logistics.ts:69-110`) →
`calibrationDays.mulcher` → `applyCalibrationConsequences`
(`src/farmbench/engine/machinery-system.ts:1234-1501`) →
`mulcherCalibrationLossPct` (`src/farmbench/engine/calibration.ts:160-166`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Mulcher has a registered calibration kind | `calibrationKindsForMachine` `machinery-logistics.ts:105` (`mulcher: ['mulcher']`); `CALIBRATION_KINDS` `calibration.ts:57-70` | Yes | source-verified |
| Interval is published | `CALIBRATION_INTERVAL_DAYS.mulcher` `calibration.ts:86-99` | 365 days; `CALIBRATION_WORKER_HOURS.mulcher` 1 h | source-verified |
| No fake planter/sprayer/combine overdue | kinds resolve per machine | Only the mulcher kind applies | source-verified |
| Cutting height / residue-spread / tyre settings checked where exposed | `configure` seam (`tyrePressureKpa`, `implementWeightKg`, `trafficLaneId` read at `src/farmbench/engine/crop-operations.ts:390-446`); `machinePhysicsForOrder` | Yes for compaction physics | source-verified |
| Calibration consequence moves real state | `mulcherCalibrationLossPct` `calibration.ts:163-166` | **No live caller** in `src/farmbench` (searched; only the definition and its constant) | source-verified (dead) |
| Bad setting disclosed up front | field status/notices; `configure_machine` refusal on capability mismatch | Yes |

## Findings

- **MULCHER-M-01** (Medium): `mulcherCalibrationLossPct` returns a 5% residue-incorporation loss when overdue, but nothing consumes it in settlement. The calibration kind therefore costs 1 h of labour without changing mulch outcome. Fix: consume it in the mulch branch of `applyFieldOperationCompletion` (scale residue incorporation / add a notice), or drop the kind. Positive: an overdue mulcher incorporates 5% less residue. Negative: a calibrated mulcher takes no debit.
