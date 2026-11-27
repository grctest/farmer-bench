# Stage 5 — Breakdown avoidance

## Stage verdict

Partially functional. Wear, hazard, roll and grounding are wired through `createMachinerySystem` with active-order callers and ready-tick recovery; no runtime replay of a seeded breakdown was executed (source-verified; runtime not re-probed).

## Scope

Trace `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `machineGrounded` and cold-start risk through `createMachinerySystem`; verify active-order caller, fuel/terrain/calibration uplifts, breakdown pauses, ready-tick return and no hidden auto-resume.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | No direct tool; wear systems run from Night. | source-verified |
| Provider schema / fallback / aliases | n/a (system stage). | source-verified |
| Dispatcher validation | n/a (system stage). | source-verified |
| Handler | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`. | source-verified |
| Engine mutation | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#rollBreakdown`, `#machineGrounded`, `#coldStartFailureRisk`, `#machineFuelBurnL`. | source-verified |
| Scheduler / Night caller | `runNightDomainPasses` / work-order caller applies wear on active orders. | source-verified |
| Persisted state / invariants | Machine condition, `grounded`, `readyTick`; `assertStateInvariants`. | source-verified |
| Observation | `get_machinery_status`, `shopAlerts`. | source-verified |
| Ledger / NAV / scoring | Event damage can write `condition:0` (`events.ts:506`) without resale recompute (MSH-12); `scoreFarmRun`. | source-verified |

## Positive path

An active order accrues wear scaled by fuel/terrain/calibration; a seeded breakdown grounds the machine and pauses the order until `readyTick`.

## Negative / guard path

A grounded machine cannot start new work; no hidden auto-resume exists. Event damage leaves resale stale (MSH-12).

## Citations

`src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#rollBreakdown`, `#machineGrounded`, `#coldStartFailureRisk`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `src/farmbench/engine/events.ts:506`; `src/farmbench/engine/scoring.ts:458`.

## Stage findings

- **MSH-12 — Low — still-open:** event damage leaves resale stale; see findings-and-fixes.md.
