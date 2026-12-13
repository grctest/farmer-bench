# Stage 5: Settings, calibration: best and worst

Verdict: **Functional**. The roller has no fake calibration, and the earlier ROLL-NO-CALIBRATION caveat is resolved.

Trace: `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:225`)
→ `calibrate_equipment` (`src/farmbench/tools/registry/machinery-logistics.ts:112`)
→ `calibrationKindsForMachine` (`machinery-logistics.ts:69-110`) →
`calibrationKindsForMachine` returns `[]` for a roller →
`CALIBRATION_NOT_APPLICABLE`.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| No planter/sprayer/combine calibration applied to the roller | `calibrationKindsForMachine` `machinery-logistics.ts:69-110`: `byKind` has no `roller` | Returns `[]`; calibrate refuses with `CALIBRATION_NOT_APPLICABLE` and a reason | source-verified |
| Published intervals unchanged | `CALIBRATION_INTERVAL_DAYS` `src/farmbench/engine/calibration.ts:86-99` | planter 365, sprayer 180, combine 365, tyres 365 | source-verified |
| Tyre pressure / ballast settings reach the model where exposed | `configure` seam `src/farmbench/engine/state/land-state.ts`; `machinePhysicsForOrder` reads `configure.tyrePressureKpa`/`implementWeightKg`/`trafficLaneId` (`src/farmbench/engine/crop-operations.ts:390-446`); `MACHINE_FACTORY_OPTIONS` ballast (`src/farmbench/engine/machinery.ts:1311-1316`) | Yes for compaction physics |
| Stale setting disclosed through observation, not only yield loss | field status publishes compaction/water; notices carry enabling tools | Yes |
| `applyCalibrationConsequences` changes real state only for genuine kinds | `machinery-system.ts:1260-1500` | Roller has no kind, so no consequence fires for it |
