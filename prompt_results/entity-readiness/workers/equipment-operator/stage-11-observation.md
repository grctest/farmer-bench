# Stage 11 — Observation and the next enabling tool

Scope: verify observation discloses operator skill, certs, specialty, fatigue, hours, wage, no-show risk, calibration and blocked work with named next action. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Operator disclosure | `buildObservation` (`observe.ts`), `get_worker_exposure`, readiness view | source-verified | role/skill/certs/specialty/fatigue/hours/wage/no-show |
| Calibration/blocked work | `machinery-system.ts` views, `get_action_capacity` | source-verified | calibration status and blocked bindings visible |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | train/certify/rest/reassign/calibrate |
| Gate-specific alerts | scheduler gate failures surfaced through work-order alerts | source-verified | exact gate named |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_observation`, `get_worker_exposure`, `get_action_capacity` |
| Registration / availability | read-only tools in their phases |
| Handler | handlers project persisted state |
| Engine mutation | none (projections) |
| Scheduler/Night caller | `runTick` refresh |
| Persisted state / invariants | no mutation |
| Observation / alert | no hidden state needed: certify/rest/repair/calibrate named |
| Ledger/NAV settlement | n/a for read-only tools |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-04 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: observation shows operator missing `wps_handler` and names `manage_workforce certify`.
- Negative: qualified, rested, calibrated operator shows no blocked-work alert.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-04`. No runtime provider or full suite was run.
