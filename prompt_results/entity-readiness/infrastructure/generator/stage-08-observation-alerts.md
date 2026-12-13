# Stage 8 — Observation and alerts

**Result: Functional**, with one watch-list mapping gap (L-05).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Status tool | `get_infrastructure_status`, phase `'*'`: condition, due day, days until due, overdue, failed, repair cost, service factor, enabling tool | `src/farmbench/tools/registry/infrastructure.ts:388-443` | source-verified |
| Power status tool | `get_power_status`: capacity, fuel, auto-transfer, switch conditions, low-reserve alert, `powerAvailable`, export quote, outage hazard | `src/farmbench/tools/registry/operations.ts:893-930` | source-verified |
| Observation assets | `observation.infrastructure.assets` = id, kind, condition, due day, failed | `src/farmbench/engine/observe-views.ts:2288-2296` | source-verified |
| Observation power | `observation.infrastructure.power` = grid state, kW, fuel, reserve hours, paused automation ids | `src/farmbench/engine/observe-views.ts:2297-2313` | source-verified |
| Low-reserve alert | `GENERATOR_LOW_RESERVE` with `refuel_generator` in the observation tail | `src/farmbench/engine/observe-views.ts:4385`; `power-system.ts:798-839` | source-verified |
| Fuel deadline | `generator_refuel` deadline names `refuel` (L-04) | `src/farmbench/engine/observe-alerts.ts:878-886` | source-verified |
| Asset watch | generator maps to watch kind `structure`, whose `affects` is `[]` and whose healthy tool is `get_structure_status` | `src/farmbench/engine/observe-views.ts:1947-1985`, `:2036-2051`, `:2123-2148` | source-verified |
| Watch bounds | 48 rows, deterministic blocked-first ordering | `src/farmbench/engine/observe-views.ts:1924-1936`, `:2218-2229` | source-verified |
| Notice enabling tool | `INFRASTRUCTURE_FAILED → repair_infrastructure_asset`; notices carry the field directly | `src/farmbench/engine/observe-alerts.ts:3840`; `infrastructure-assets.ts:3341-3367` | source-verified |

## Finding L-05 (Low) — the generator watch row claims no affected service

`ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND.generator = 'structure'` and `ASSET_WATCH_AFFECTS_BY_KIND.structure = []`, so a generator row (the module's own comment says a watch row names the service it exists for) reports no affect, and a healthy row points to `get_structure_status`, which does not report generator fuel or backup power. The `AssetWatchAffect` vocabulary has no power member. Fix: add a power affect (or map the generator to a kind that names power) and point the healthy row at `get_power_status`. Regression: a failed generator row is blocked with a power affect and the repair tool; a healthy one points at `get_power_status`.
