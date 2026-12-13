# Stage 8 — The cooler as an enabling tool

**Result: Functional.** Downstream harvest, holding and sale actions detect the cooler and refuse a missing, failed or over-capacity store.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Harvest gate | a flower harvest without a serviceable cooler re-queues the order (stand intact) and posts `COOLING_REQUIRED` with the enabling tool | `src/farmbench/engine/crop-completion.ts:1442-1478` | source-verified |
| Sale gate | a flower lot sale is refused `COOLING_REQUIRED` (or requires the cooler) before cash moves | `src/farmbench/tools/registry/market-channels.ts:761-776` | source-verified |
| Hold gate | `hold_flowers` requires a serviceable cooler and remaining bunch capacity | `src/farmbench/tools/registry/storage.ts:1785-1799` | source-verified |
| Capacity gate | `COOLER_FULL` carries held/capacity/remaining | `src/farmbench/engine/infrastructure-assets.ts:483-548` | source-verified |
| Observation disclosure | `flowerCoolerAlerts` publishes non-serviceable and full coolers with codes and enabling tools; `get_infrastructure_status` lists the asset; the storage readout publishes retention/holding | `src/farmbench/engine/observe-alerts.ts:2448-2490`, `:2801`; `src/farmbench/tools/registry/infrastructure.ts:388-443` | source-verified |
| Availability | `build_structure`, `manage_storage` and the sale tools are provider-visible; no domain prerequisite hides the cooler path | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/tools/registry/structures.ts:343-420` | source-verified |

## Trace

Cut flower stand → harvest completion: `flowerCoolingGate` must pass, else queued with `COOLING_REQUIRED` and `build_structure`/`repair_structure` named → bunches minted → `hold_flowers` puts them in the cooler under capacity → florist sale requires the gate again and prices the persisted grade. A cooler built and paid for therefore gates real downstream actions rather than being decorative.
