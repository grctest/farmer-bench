# Stage 4: Settings, depth and calibration

Verdict: **Functional**. Depth and passes are validated engine settings with a
live seedbed/weed consequence, and the cultivator-depth gauge has a real cost.

Trace: `start_work_order` till args → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:546-590`) →
`applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts:1585`,
till branch `1823-2025`) → `tillPassQuality` (`1573-1577`) and
`tillWeedMultiplier` (`1580-1583`) → `applyCalibrationConsequences`
(`src/farmbench/engine/machinery-system.ts:1379-1389`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Depth and passes validated | `registry-work-orders.ts:546-590` | depth (0,20] cm; passes 1–3 integer; else `VALIDATION_ERROR` | source-verified |
| Proper pass prepares seedbed | `crop-operations.ts:1853-1885` | `seedbedPrepared` at depth ≥10 with ≥1 pass; `seedbedQuality` scales with depth/passes | source-verified |
| Proper pass cuts the weed seedbank | `crop-operations.ts:1865-1875, 2000`; `tillWeedMultiplier` `1580-1583` | Multiplier 0.6–0.97 applied to `weedSeedbank` | source-verified |
| Shallow/invalid pass is not full work | `tillPassQuality` `1573-1577` | 2 cm pass → 0.1 quality | source-verified |
| Depth-gauge calibration seam is live | `CALIBRATION_KINDS` `src/farmbench/engine/calibration.ts:57-70`; 365 d `86-99`; overdue gauge ×0.8 seedbed (`crop-operations.ts:124, 1849-1860`) + 3% draft fuel (`calibration.ts:368-378`); notice `machinery-system.ts:1379-1389` | Yes | source-verified |
| Cannot label "seedbed ready" with no state change | depth/passes are engine effects, not labels; field stamp written only from settlement | Yes | source-verified |

## Notes

- Applicable calibration kind for this implement is `cultivator_depth`
  (`calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:69-110`).
