# Stage 10 — Observation and recovery

**Result: Functional.**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Cooler alerts | `flowerCoolerAlerts` publishes non-serviceable (`COOLING_REQUIRED`, high) and full (`COOLER_FULL`, medium) coolers with held/capacity numbers | `src/farmbench/engine/observe-alerts.ts:2448-2490` | source-verified |
| Alert wiring | included in the observation alert tail | `src/farmbench/engine/observe-alerts.ts:2801` | source-verified |
| Asset disclosure | `observation.infrastructure.assets` lists the cooler asset (condition, due day, failed) | `src/farmbench/engine/observe-views.ts:2288-2296` | source-verified |
| Retention readout | `drainageRetentionReadout`-style storage readout publishes holding/retention and the set day | `src/farmbench/engine/observe-views.ts:637-652` | source-verified |
| Status tools | `get_infrastructure_status` (condition, due, overdue, failed, service factor, enabling tool) and `get_storage_status` | `src/farmbench/tools/registry/infrastructure.ts:388-443`; `storage.ts:2384-...` | source-verified |
| Specific codes | `COOLING_REQUIRED`, `COOLER_FULL`, `NON_ORNAMENTAL_LOT`, `INVALID_QUANTITY` are distinct and carry enabling tools | `src/farmbench/engine/infrastructure-assets.ts:384-385`, `:483-548`; `storage.ts:1770-1799` | source-verified |
| Non-destructive refusals | every refusal returns the original state; no bunch is removed | `src/farmbench/tools/registry/storage.ts:1758-1799` | source-verified |
| Recovery | repair the asset/structure, unblock capacity by selling, then re-hold; harvest re-queues with the stand intact | `src/farmbench/tools/registry/infrastructure.ts:271-386`; `crop-completion.ts:1442-1478` | source-verified |

## Trace

An owned cooler is visible in the asset projection, in storage/status reads and in the alert tail. Over-capacity, warm/failed and wrong-unit refusals are distinct, non-destructive and name the next tool (`sell_product`, `hold_flowers`, `build_structure`, `repair_structure`, `repair_infrastructure_asset`). Recovery never strands bunches: the lot stays in inventory until a valid hold or sale.

## Note

The non-serviceable alert message says "hold flowers with hold_produce" while its resolved `enablingTool` is `hold_flowers` (`observe-alerts.ts:2464-2466`). A registered-tool check resolves the hint, but the wording is stale; low-severity documentation drift, not ranked.
