# Stage 3 — Farming leased acres

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `order_input`, `plant_field`, `irrigate_field`, `harvest_field`, `activate_work_order` each resolve once with phase-appropriate entries. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Leased parcels create plantable fields with generated ids; work orders bind qualified resources or queue with an activation path. | src/farmbench/engine/state/land-state.ts#LandParcelState; src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder | source-verified | Pass |
| Executed | `invokeTool` routes to handlers; scheduler binds/queues, and completion settles into crop stand and graded lots. | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion; src/farmbench/engine/scheduler/index.ts#runScheduler | source-verified | Pass |
| Effective | `checkIrrigationFeasibility` derives feasibility from persisted rights/soil, not caller labels; leased fields enter normal agronomy. | src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility | source-verified | Pass |
| Observable / recoverable | `get_field_status` and `buildObservation` publish stand, water and pending-input state with enabling tools. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Harvest posts graded inventory once; `scoreFarmRun` consumes persisted lots. | src/farmbench/engine/scoring.ts#scoreFarmRun | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; 365-day economics not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional; no owned-land assumption blocks leased-field production in current source.

## Findings touching this stage

None in current source.
