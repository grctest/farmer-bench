# Stage 04 — Settings, depth and calibration

**Stage question:** Does a validated depth/pass actually prepare a seedbed and flush weeds, and is the `cultivator_depth` calibration seam live?

**Evidence base:** source-verified. No runtime probe.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Depth 0-20 cm, passes 1-3 validated | `tools/registry-work-orders.ts:565-605` | source-verified | true |
| `tillPassQuality` grows with depth/passes | `engine/crop-operations.ts:1521-1525` | source-verified | true |
| `tillWeedMultiplier` cuts seedbank more when deeper | `engine/crop-operations.ts:1528-1531` | source-verified | true |
| Seedbed stamp persisted | `engine/crop-operations.ts:1790-1798` | source-verified | true |
| `cultivator_depth` kind and 365 d interval | `engine/calibration.ts:47-52`, `:84-91` | source-verified | true |
| Overdue gauge x0.8 seedbed | `engine/crop-operations.ts:123`, `:1748-1758` | source-verified | true |
| Overdue gauge fuel uplift | `engine/machinery-system.ts:1000-1030` | source-verified | true |

## Trace

`start_work_order(depthCm, passes)` -> `till_soil` effect -> `applyFieldOperationCompletion` -> `seedbedPrepared/Quality/YearIndex` and reduced `weedSeedbank` -> persisted -> planting reads the seedbed (stage 09). `calibrate_equipment` stamps `calibrationDays`.

## Specifics and gaps

- A never-calibrated implement is treated as overdue from day one (`engine/calibration.ts:309-320`), so the debit is live.
- **Gap (Low, corrected):** the overdue depth gauge is disclosed by the `CULTIVATOR_DEPTH_UNCALIBRATED` notice while a till order runs (`engine/machinery-system.ts:1307-1317`), alongside the fuel uplift and the seedbed factor; only a pre-pass observation is missing (FC-04).
