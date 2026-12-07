# Stage 04 — Settings, depth and calibration

**Stage question:** Does a validated depth/pass actually change residue incorporation, compaction relief and seedbed, and is there a live calibration seam for this implement?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Depth 0-20 cm, passes 1-3 validated | `tools/registry-work-orders.ts:565-605` | source-verified | true |
| `tillPassQuality` grows with depth and passes | `engine/crop-operations.ts:1521-1525` | source-verified | true |
| `tillWeedMultiplier` cuts seedbank more when deeper | `engine/crop-operations.ts:1528-1531` | source-verified | true |
| Residue retention and compaction retention consume quality | `engine/crop-operations.ts:1771-1788` | source-verified | true |
| Seedbed stamp persisted | `engine/crop-operations.ts:1790-1798` | source-verified | true |
| `cultivator_depth` calibration kind, 365 d interval | `engine/calibration.ts:47-52`, `:84-91` | source-verified | true |
| Overdue depth gauge multiplies seedbed quality by 0.8 | `engine/crop-operations.ts:123`, `:1748-1758` | source-verified | true |
| Overdue depth gauge adds fuel uplift | `engine/machinery-system.ts:1000-1030` (`regimeFuelUplift`) | source-verified | true |

## Trace

`start_work_order` with `depthCm`/`passes` -> `till_soil` effect stored on the order -> `activate_work_order` -> scheduler advance -> `applyFieldOperationCompletion` (`engine/crop-operations.ts:1533`, till branch `:1711`) reads `depthCm`, `passes`, `machinePhysicsForOrder` condition factor, `calibrationOverdue('cultivator_depth')` -> writes `residueKgHa`, `compaction`, `weedSeedbank`, `phosphorusStratification`, `seedbedPrepared/Quality` -> persisted field. `calibrate_equipment` (`tools/registry/machinery-logistics.ts:113`) stamps `calibrationDays`.

## Specifics and gaps

- A never-calibrated plow is treated as overdue from day one (`engine/calibration.ts:309-320`), so the depth-gauge debit is live immediately, not a silent no-op.
- `applyCalibrationConsequences` (`machinery-system.ts:1166`) skips machines with no `calibrationDays` for non-plant operations; the depth consequence is nevertheless applied in the completion and fuel paths, which call `calibrationOverdue` directly.
- No depth-gauge *observation* alert was found that names the plow before a pass; the debit is discovered through fuel and seedbed quality. Low-severity observability gap.
