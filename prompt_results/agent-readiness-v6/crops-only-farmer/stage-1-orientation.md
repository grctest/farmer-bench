# Stage 1 - Orientation

**Verdict: Fully functional** (read-only surface).

An agent can ground itself before acting: field status, crop guide, the farm
observation, soil and weather reads, and action capacity are registered in the
`observe`/`field_work`/`scheduler` groups, are phase `'*'` where expected, and are
backed by real engine readers rather than placeholders. This stage is read-only,
so the "executed/effective" gates reduce to "the handler reads persisted truth
and never mutates".

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `get_observation` is order 0 in the observe group and returns the assembled observation | `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| `get_field_status` (order 1.5), `get_nav_breakdown` (6.6) and `get_crop_guide` (7.5) are registered in the observability group, phase `'*'` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`; `lat.md/tool-catalog.md` | source-verified |
| Field status publishes trafficability and its reason, the stand, per-zone detail (`get_zone_detail`) and next enabling hints | `src/farmbench/tools/registry/observability.ts` lines ~498-640 (`trafficable`, `trafficabilityReason`, `nextEnablingTool`) | source-verified |
| `get_crop_guide` derives stage names and GDD from the catalog and publishes `bulletin.stageAliasMap` without rewriting settlement stages | `src/farmbench/tools/registry/observability.ts#getCropGuide`; `lat.md/tool-domains.md#Crop guide aliases` | source-verified |
| `get_action_capacity` is a scheduler read that reports capacity plus paused orders with a predicted clear tick | `src/farmbench/tools/registry/scheduler.ts` lines ~194-330 (`pausedOrders`, `predictedClearTick`) | source-verified |
| `get_fields`, `get_inventory`, `get_work_orders`, `get_notices` and `get_soil_report` are paged read-only observe entries | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (orders ~366-905) | source-verified |
| `get_weather_forecast` is a registered observe read; field weather comes from the seeded weather stream, not a live oracle | `src/farmbench/tools/registry/observe.ts` line ~500; `src/farmbench/engine/weather.ts` | source-verified |
| The crops-only persona has no livestock prerequisite for any of these reads | `src/farmbench/tools/registry.ts#availableToolsForState` (only `LIVESTOCK_ONLY_TOOLS` are gated) | source-verified |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `get_observation`, `get_field_status`, `get_zone_detail`, `get_crop_guide`, `get_fields`, `get_inventory`, `get_work_orders`, `get_notices`, `get_soil_report`, `get_nav_breakdown`, `get_weather_forecast` - each a paged/read tool with identity, filter and paging keys (registry-generated schemas; read tools narrowed to described ids plus `detail`/`cursor`/`offset`/`limit`) |
| Registration / availability predicate | One entry each in `observeToolEntries`, `observabilityToolEntries`, `schedulerToolEntries`; phase `'*'` for the observation reads; no domain prerequisite on a crops-only farm |
| Handler | The registry handler bodies in `src/farmbench/tools/registry/observe.ts`, `observability.ts`, `scheduler.ts` |
| Engine mutation | None - read-only entries (`isReadOnlyTool`), `dry_run` deliberately rejected on the observe domain |
| Scheduler / Night caller | Not applicable to reads; `get_action_capacity` reads the same capacity snapshot the scheduler dispatches against |
| Persisted state / invariants | No writes; reads `FarmState` fields, work orders, notices, soil, weather and capacity |
| Observation / alert | This stage *is* the observation surface; alerts are projected by `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
| Ledger / NAV settlement | `get_nav_breakdown` reads the scoring breakdown; no posting |
| Exact source symbol | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `#getCropGuide`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; `src/farmbench/engine/observe.ts#buildObservation` |
| Evidence class | source-verified |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | One registry entry per read; provider-visible closed schemas. |
| Reachable | Pass | Phase `'*'`, no domain prerequisite, no cash/inventory gate for reads. |
| Executed | Pass (read-only) | Handlers read persisted state; no mutation to route. |
| Effective | Pass | Values come from engine readers (`buildObservation`, field status, capacity), not caller labels. |
| Observable and recoverable | Pass | This stage is the observation surface; no rejection path beyond paging validation. |
| Settled and durable | n/a | No ledger or NAV posting; `get_nav_breakdown` only reads. |
| Repeatable and economical | Pass | Pure reads, deterministic, free. |

## Stage findings

None. Cross-stage note: the orientation reads are complete, but what they
report inherits the settlement gaps in stages 3-5 (for example a zoned stand's
harvest readiness is zone truth while the lot settlement is not).
