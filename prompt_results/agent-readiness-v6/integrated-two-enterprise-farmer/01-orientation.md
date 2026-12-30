# 01 — Orientation

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Opening scenario: default seed-1 standard farm · Horizon: 365-day crop-year attempt.

Primary persona: a farmer running a **bees + crop pollination** loop on `F-001` (40 ac).

## What the agent can see before starting

`get_field_status`, `get_herd_status`, `get_apiary_quality`, `get_profit_levers`, and `get_observation` are all provider-visible (`providerVisibleTools`, 533 admitted tools) and all five returned `OK` in the seeded orientation probe. The opening farm has one bare 40-acre field (`F-001`), a 60-layer flock (`H-001`), no apiary, 10,000,000 c cash, and a delivered 10-unit fleet. `activeDomains` begins as `['farm','livestock','machinery','storage']`; establishing an apiary adds `apiary` and `bees`.

## Evidence matrix — orientation stage

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| Public tool surface | `get_field_status`, `get_herd_status`, `get_apiary_quality`, `get_profit_levers`, `get_observation` all returned `OK`; `get_action_capacity` returned the shared phase capacity | runtime-probed | `probes/probe-19-orientation.seed1.log` |
| Registration / provider visibility | All five orientation tools are admitted; `providerVisibleTools()` returns 533 tools, and the full primary-tool list was present in the probe | runtime-probed + source-verified | `src/farmbench/tools/registry.ts#providerVisibleTools`; `#exportToolSchemas`; `#listTools` |
| Phase / availability | The five reads are available in the evening opening state. Field status and herd status are read-only; apiary quality is available even with an empty apiary | runtime-probed | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry.ts#availableToolsForState` |
| Tool schema | `get_field_status` accepts `fieldId`/`field_ids`/`cursor`/`limit`/`include_zones` and returns `fields,total,nextCursor,sprayLabelPolicy`. `get_observation` returns the consolidated view (`domains`, `navBasis`, `fields`, `herds`, `apiary`, `workOrders`, `capacity`, `alerts`, etc.) | runtime-probed + source-verified | `input-schema-fallbacks.json`; `probes/probe-19-orientation.seed1.log` |
| Handler | `observabilityToolEntries` / `foundationToolEntries` project engine readers; `get_profit_levers` reports `levers`, `opportunityReport`, and `caveats` | runtime-probed + source-verified | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` |
| Shared capacity before starting | `get_action_capacity` exposes `crew: 1`, `machines: 10`, `trucks: 1`, `availableCrewHours: 5.661`, `overheadReserveHours: 1.357`, `apiaryChoreCapacity` (direct-charge, 8/phase), and `livestockChoreCapacity` (direct-charge, 8/phase) | runtime-probed | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Cross-domain coexistence | After apiary establishment, the report reads both `H-001` and `B-001` without state conflict; the bee placement is `near_bloom` with persisted `placementFactor: 0.655` | runtime-probed | `probes/probe-19-beecrop-loop.seed1.log` |
| Invariants after orientation reads | Dispatcher validates state after every non-read; read-only calls do not mutate state. `assertStateInvariants` is the full hub check; `assertSummaryInvariants` always runs on ticks | source-verified | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Observation / alerts | `get_observation` publishes `domains`, `fields`, `herds`, `apiary`, `workOrders`, `capacity`, `alerts`, `deadlines`, `navBasis`, `settlementBasis` | runtime-probed | `src/farmbench/engine/observe.ts#buildObservation` |
| Ledger / NAV | Not mutated by orientation reads; the opening cash is 10,000,000 c and `navBasis: "holding"` | runtime-probed | `probes/probe-19-orientation.seed1.log` |

## Findings from this stage

- The orientation surface discloses both enterprises, prerequisites (no apiary present), shared capacity, and the next enabling tools. No defect found in the orientation reads.
- `get_herd_status` still reports the pre-existing 60-layer flock. The audit treats that flock as opening background and keeps the audited loop to apiary + crop.

## Gate verdict

- Exposed: **yes** (one registry name per tool; provider-visible; schema present).
- Reachable: **yes** (evening reads returned `OK`).
- Executed: **yes** (real handlers executed; no state mutation expected).
- Effective: **yes** (observations reflect persisted seed-1 state).
- Observable/recoverable: **yes**.
- Settled/durable: not applicable to reads.
