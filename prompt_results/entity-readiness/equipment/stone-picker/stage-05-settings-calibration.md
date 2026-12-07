# Stage 5 — Settings, calibration: best and worst

**Question:** Does the stone picker avoid a fake overdue interval, and are screen/depth/tyre settings checked where exposed with real state moves for a genuine breach?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Partial | source-verified |
| Reachable | Partial | source-verified |
| Executed | Partial | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| No planter/sprayer/combine interval invented for the picker | `CALIBRATION_KINDS` `calibration.ts:54`; mapping `machinery-logistics.ts:67` | source-verified | Pass |
| `stone_picker` maps to any calibration kind | `calibrationKindsForMachine` `machinery-logistics.ts:67` — no `stone_picker` entry ⇒ `[]` | source-verified | **Gap: none at all** |
| `applyCalibrationConsequences` moves state for a picker breach | `machinery-system.ts:1166` — no stone branch | source-verified | **No** |
| Screen/depth/tyre settings persisted | `MachineState.configure` (`installedOptions`, `tyrePressureKpa`) | source-verified | Partial — no picker-specific tolerance |

## Trace

`calibrate_equipment` → `calibrationKindsForMachine` returns `[]` → no kind to calibrate → no consequence.

## Specifics and gaps

- STONE-04: the picker has no calibration kind, so there is neither a fake interval (good) nor a real setting check (gap). A bad screen setting is not disclosed before the field is worked.
