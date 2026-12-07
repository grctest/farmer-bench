# Stage 5 — Settings, calibration: best and worst

**Question:** Does the weeder avoid a bogus overdue interval, and are working depth, tine spacing and tyre pressure checked where exposed with a real consequence?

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
| No planter/sprayer/combine interval invented | `CALIBRATION_KINDS` `calibration.ts:54`; mapping `machinery-logistics.ts:67` | source-verified | Pass |
| `weeder` maps to any calibration kind | `calibrationKindsForMachine` `machinery-logistics.ts:67` — no `weeder` entry ⇒ `[]` | source-verified | **Gap: none** |
| `applyCalibrationConsequences` moves state for a weeder breach | `machinery-system.ts:1166` — no weeder branch | source-verified | **No** |
| Depth/tine/tyre settings persisted | `MachineState.configure` (`installedOptions`, `tyrePressureKpa`) | source-verified | Partial — no weeder tolerance |

## Trace

`calibrate_equipment` → `calibrationKindsForMachine` returns `[]` → nothing to calibrate → no consequence.

## Specifics and gaps

- WEEDER-04: no bogus overdue interval (good) but also no setting check or upfront disclosure for a mis-set depth. A weed surge appears later without a calibration explanation.
