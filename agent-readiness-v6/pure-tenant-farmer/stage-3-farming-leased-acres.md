# Stage 3 — Farming leased acres

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`order_input`, `plant_field`, `irrigate_field`, `harvest_field`, and `activate_work_order` on leased fields: new fields enter normal agronomy/scheduler paths, water rights/leases suffice, and no owned-land assumption blocks production.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | field tools registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fieldId/field_id`, seed units, mm aliases admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | closed required alternatives |
| Handler | field-work/input invokes | work orders bind or queue |
| Engine mutation | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/engine/scheduler/index.ts#runScheduler` | plant/harvest settle into stands/lots |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | Night progression |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` | water-date invariant holds after irrigation |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | pending inputs/deadlines published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | leased production settles as normal crop sales |

## Positive path

Leased fields are ordinary `FarmState.fields` entries, so `plant_field` and harvest work orders operate unchanged; `checkIrrigationFeasibility` and water rights gate irrigation independent of ownership; `activate_work_order` binds a machine/operator or queues.

## Negative / guard path

Missing water rights/lease, unqualified resources, or no cash for inputs produce specific rejections with enabling tools. Work orders that cannot run do not consume seed.

## Findings

No stage-specific finding.
