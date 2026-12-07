# Stage 1 — Orientation

Do observation tools surface the active domains, capabilities and current farm plan before the pivot?

## Verdict: Functional

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_observation`, `get_farm_plan_status` |
| Registration/availability | observe/finance domains |
| Handler | `buildObservation` (`observe.ts:3240-3241`); `farmPlanToolEntries` (`farm-plan.ts:100-120`) |
| Engine mutation | none |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.extendedSystems.farmPlan` |
| Observation/alert | `domains`, `capabilities` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/observe.ts:3240-3241`; `src/farmbench/tools/registry/farm-plan.ts:110-118` |
| Evidence class | source-verified |

## Trace

`buildObservation` publishes `domains: activeDomains(state)` and `capabilities: domainCapabilityMap(state)` (`observe.ts:3240-3241`), and the dispatcher echoes active domains in prerequisite rejections (`dispatcher.ts:1185`). `get_farm_plan_status` returns filed plans and the current plan (`farm-plan.ts:110-118`). The agent can orient before pivoting. (That the domain list is incomplete for land/bees is stage 4.)
