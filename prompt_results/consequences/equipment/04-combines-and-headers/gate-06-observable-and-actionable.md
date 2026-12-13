# Gate 6 — Observable and actionable

**Gate verdict: PASS for settings loss, mismatch, grounding, fire, service, moisture/grade; PARTIAL for combine calibration and grain-path cleanout; FAIL for rock-trap and tank-full at baseline.**

## Observation inventory (source-verified)

| Consequence | Observation | Fields | Source |
|---|---|---|---|
| Extreme settings | `COMBINE_SETTINGS_LOSS` notice with rotor % and dockage c/bu | loss, dockage | crop-completion-harvest |
| Header mismatch | `IMPLEMENT_INCOMPATIBLE` with detail/mismatch loss and dockage; acknowledged override prices it | crop, header, loss | machine-capability, harvest |
| Rock ingestion | `rockIngestionDowntimeDays` in the harvest report; `outOfService`/`readyTick` in status | downtime | crop-completion-harvest |
| Stone strike | Ledger posting with field id and condition loss (no dedicated notice) | cash, condition | postHarvestLedger |
| Machine fire | `MACHINE_FIRE` notice with before/after condition, ready tick, repair tool, posted loss | full | machinery-system |
| Service due | `SERVICE_DUE` notice names `schedule_maintenance`; `hoursUntilService`/`dueInKm` in status | yes | machinery-system, status |
| Calibration | raw `calibrationDays` map; **no combine-specific notice** in `applyCalibrationConsequences` | partial | machinery-system |
| Grain tank | `GRAIN_TANK_FULL` code + `unload_grain` enabling tool (only when the tank seam exists) | yes for purchased combines | machine-capability |
| Wet lot | Moisture/grade and wet-holding clock on the lot; storage alerts | yes | harvest, drying |
| Grain-path cleanout | no tool, no notice | **fail** | harvest |

## Gaps

- The opening combine never shows `grainTankBu`/capacity, so a full tank is invisible and `unload_grain` refuses with "machine has no grain tank".
- An overdue combine calibration is priced (2% base rotor loss) but never announced with a cause-level notice; the agent must infer it from the raw stamp.
- The rock trap cannot be inspected or engaged, so the 25,000c ingestion bill appears without a mitigation path.

## Evidence

Source-verified. Whether agents notice: **not re-probed**.
