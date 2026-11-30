# Stage 3 — Planting execution

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Proposed/queued/active states, `activate_work_order`, seed consumption, establishment factor, intended day and scheduler completion are wired; booked orders do not pay seed while unexecutable. | src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder; src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder; src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `plant_field` (*) with real seed units, machine/operator; `activate_work_order`.
- **Registration and availability predicate** — Work orders bind qualified resources or queue with activation path.
- **Handler** — `createPlantingWorkOrder` queues/binds; activation consumes seed once; completion writes stand.
- **Engine mutation / Night caller** — `runScheduler` settles active orders.
- **Persisted state and invariants** — Seed/stand state validated at commit; queued seed not double-consumed.
- **Observation/alert** — `buildObservation` exposes work-order status and enabling tools.
- **Ledger/NAV settlement** — Seed cost posted once.
- **Exact source symbol / evidence class** — tools/registry-work-order-planting.ts, tools/registry-work-order-activation.ts#activateOperationWorkOrder, engine/scheduler/index.ts#runScheduler — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
