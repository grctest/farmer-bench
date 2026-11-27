# Stage 6 — Settings and calibration (`flower_cutter`)

**Stage verdict: Partially functional (source-verified; FC-04).**

| Gate | Evidence |
|---|---|
| Tool | `calibrate_machine` / machinery configuration settings; no flower-specific cut-height tool found. |
| Schema | Generated closed keys for configure include `machineId`, `options`, `implementWeightKg`, `tyrePressureKpa`; no cut-height/blade-tolerance key. |
| Engine | `CALIBRATION_KINDS` includes `mower` with a 365-day interval and 1 worker-hour (`calibration.ts:45-97`); `applyCalibrationConsequences` runs in the Night machinery pass (`machinery-system.ts:511,931`). |
| Scheduler/Night | `kitCalibrationDays` stamps a baseline at purchase for applicable kinds (`registry/machinery.ts:326-345,1275-1282`); no flower-specific stamp. |
| State/invariants | `machine.calibrationDays` persisted and validated for finite days (`invariants.ts:1201-1216`). |
| Observation/alert | Status publishes `calibrationDays`; no cut-height readout. |
| Ledger/NAV | Calibration itself does not post cash in the mower case; breach consequences are state effects. |
| Symbols | `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `machinery-system.ts#applyCalibrationConsequences`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| No bogus planter/sprayer/combine interval invented for the cutter | source-verified | Those kinds exist for their own machines; the cutter is stamped only under `mower`. |
| Genuine cut-height/blade tolerance checked where exposed | **source-verified absence** | No cut-height/blade symbol or tool argument exists — FC-04. |
| `applyCalibrationConsequences` changes state for a real breach | source-verified | Live Night caller; generic mower consequences only. |

**Findings:** FC-04 (Medium). Fix: add a `flower_cutter` calibration kind with a published cut-height/blade tolerance and disclose it in status before acreage is cut, or document that the generic mower routine is the only seam. **Regressions:** positive — a due cut-height calibration changes a state-derived grade factor; negative — no calibration seam → no invented effect and no crash.
