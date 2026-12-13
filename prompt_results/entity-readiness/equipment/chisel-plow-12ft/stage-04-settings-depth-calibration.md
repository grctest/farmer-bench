# Stage 4: Settings, depth and calibration

Verdict: **Functional**. Depth and pass count are validated state, and the
cultivator-depth calibration gauge has a live consequence.

Trace: `start_work_order` till args → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts:546-590` shallow `till_soil`,
`797-830` deep-rip validation) → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:1585`, till branch `1823-2025`) →
`tillPassQuality` (`crop-operations.ts:1573-1577`) →
`applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:1379-1389`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Depth and passes validated | `registry-work-orders.ts:546-590` | depth (0,20] cm; integer passes 1–3; else `VALIDATION_ERROR` |
| Deeper pass changes residue incorporation | `crop-operations.ts:1878-1885` (residue retention reads seedbed quality), `1965, 2008` | Higher quality retains less residue (more incorporation) | source-verified |
| Depth changes compaction relief | `crop-operations.ts:1858-1900` | `compactionRetention = 0.7 − quality×0.15 + worn`, divided by depth factor | source-verified |
| Deep-rip settings change the subsoil | `crop-operations.ts:1903-1945` | `deepCompaction` relief 0.55 × deepReach × spacing; rooting depth rises | source-verified |
| Shallow/invalid pass is not full work | `tillPassQuality` `1573-1577`: depth/20 × pass factor | 2 cm pass yields 0.1 quality | source-verified |
| Cultivator-depth calibration seam is live | `CALIBRATION_KINDS` `src/farmbench/engine/calibration.ts:57-70`; 365 d `86-99`; overdue gauge multiplies seedbed `crop-operations.ts:1849-1860` by `CULTIVATOR_DEPTH_SEEDBED_FACTOR` 0.8 (`crop-operations.ts:124`) and adds 3% draft fuel (`calibration.ts:368-378`); notice `machinery-system.ts:1379-1389` | Yes | source-verified |
| Agent cannot label a pass "deep" with no effect | depth is an engine setting, not a label; `deepDepthCm` bounds-checked `registry-work-orders.ts:797-830` | Yes | source-verified |

## Notes

- The chisel plow's applicable calibration kind is `cultivator_depth`
  (`calibrationKindsForMachine` `src/farmbench/tools/registry/machinery-logistics.ts:69-110`).
