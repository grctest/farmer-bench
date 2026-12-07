# Stage 4 - Settings and calibration (best and worst)

## Stage question

Does `calibrate_equipment` reset the 365-day tyre clock on the correct truck ID, does `configure_machine` record the trailer configuration per unit, and is a misconfigured second truck rejected with an actionable correction?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `calibrate_equipment`, `configure_machine`. |
| Reachable | Pass | source-verified | Truck kind admits `tyres`. |
| Executed | Pass | source-verified | Stamp is keyed by `machineId`. |
| Effective | Pass | source-verified | Tyre overdue raises that truck's burn. |
| Observable & recoverable | Pass | source-verified | `TYRES_UNCALIBRATED`; status per unit. |
| Settled & durable | Pass | source-verified | Persisted per machine. |
| Repeatable & economical | Pass (technical) | source-verified | Idempotent by day. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Tyre interval 365 | `src/farmbench/engine/calibration.ts:84-89` | source-verified | Confirmed |
| Truck `['tyres']` | `src/farmbench/tools/registry/machinery-logistics.ts:97` | source-verified | Wired |
| Stamp per machine index | `machinery-logistics.ts:123-129,271-280` | source-verified | Wired |
| Configure status | `src/farmbench/tools/registry/machinery.ts:784-785` | source-verified | Wired |

## Full trace

- Public tool: `calibrate_equipment {machineId, kind:'tyres'}`.
- Handler: finds the machine by ID, stamps its `calibrationDays`.
- Observation: per-unit status.

## Source-verified specifics

- Calibration is per machine record, so calibrating the second truck does not touch the first.

## Gaps

- None material.
