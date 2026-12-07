# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show one effect and one wear charge per night in settled state?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | No dedicated tool; evidence is persisted asset condition, `lastAutomationNight`, notices and effect state. |
| Registration/availability | Scheduler is in the standard system set (`src/farmbench/engine/systems.ts:171-185`). |
| Handler | Effects and wear are real state transitions. |
| Engine mutation | Condition, inventory, herds, dryer lots and ledger change. |
| Scheduler/Night caller | Once per Night tick. |
| Persisted state/invariants | `lastAutomationNight` written only if executions exist **and** a power seam exists (`src/farmbench/engine/automation.ts:798-809`). |
| Observation/alert | `AUTOMATION_EXECUTED` notices are emitted by the scheduler for each execution regardless of the power seam (`src/farmbench/engine/scheduler/index.ts:2109-2133`). |
| Ledger/NAV | Fuel/maintenance/labour postings as described. |
| Source symbol | `src/farmbench/engine/automation.ts#runNightAutomations`. |
| Evidence class | source-verified; runtime not re-probed. |

## Trace

Wear is exactly one point per asset per executed Night by construction, and the effect runs once. A fixed-seed year would settle condition downward at that rate and replay deterministically (canonical hash + golden/reference checks, `README.md:3,47`), but this audit did not execute it and cannot report realized counts.

Observability gap (F15-4): the structured `lastAutomationNight` execution log is dropped on a farm with no power seam, which is the default. Notices still carry the executions, but the compact per-night log the agent could diff is missing exactly in the common case.

This stage is partially functional.
