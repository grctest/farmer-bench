# Stage 3 — Partner enterprise work

Stage verdict: **Partially functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

Feed, water, care, health, planting, spraying, harvest, and work orders for the second domain; verify `get_action_capacity`, qualification, and whether one enterprise can starve the other.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | work/care tools registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `machineId`, `operatorId`, `fieldId` admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | field-work/livestock invokes | bind or queue work orders |
| Engine mutation | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/agronomy.ts` | shared capacity, pollination at flowering |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | pause/resume and Night progression |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | both domains remain valid |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | capacity and qualification published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | combined result |

## Positive path

`capacityResourcesForState` is single-sourced from fleet and payroll; work orders bind qualified resources or queue with resume conditions. Crop work completion at the flowering stage computes `pollinationFactor` from persisted hives and passes it into yield telemetry, so bee placement changes production when a flowering work order completes.

## Negative / guard path

Qualification/capacity shortfalls queue orders with actionable `enablingTool` notices instead of silently charging. Missing pollination (no hives) yields factor 1, not a crash.

## Findings

- **F19-01 (Medium):** pollination is applied only when `field.cropStand?.stage === 'flowering'` during work-order completion (`src/farmbench/engine/agronomy.ts`, `pollinationFactor` call). Hive placement is persisted but does not change yield if no flowering-stage crop work order completes. Fix: apply the persisted pollination factor at harvest completion too, or surface a flowering-stage deadline that forces the completing work order.
