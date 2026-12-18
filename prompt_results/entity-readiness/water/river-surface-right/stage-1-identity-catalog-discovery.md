# Stage 1 — Identity, catalog and discovery (`river_surface_right`)

Verdict: **Fully functional** (catalog identity and discovery). **source-verified**.

## Persona

Seed `7`, ruleset `standard`, base farm with `irrigation_pivot`/`home_yard`, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Catalog row is surface, 420 LPM, 80 ML, 0.9 kWh/ML, 11¢/kWh, 75% reliability | `catalog/data/water/water.json` `:16-25`; `catalog/schemas.ts#WaterSourceDefinitionSchema:882-899` | source-verified | pass |
| Loader validates shape and rejects duplicate ids | `catalog/water.ts#loadWaterCatalog:10-14`, `#parseWaterCatalog:17-33` | source-verified | pass |
| Canonical lookup by id | `catalog/water.ts#waterSourceById:41-46` | source-verified | pass |
| Reliable flow clamps factor to 0..1 | `catalog/water.ts#waterSourceReliableFlowLpm:49-57` | source-verified | pass |
| Drought availability with surface cutoff `0.35+(1−rel)·0.5` | `catalog/water.ts#waterSourceDroughtAvailability:63-79` | source-verified | pass |
| `get_water_status` exposes both sources and drought behaviour | `tools/registry/water.ts#waterToolEntries:113-314` | source-verified | pass |
| snake_case → `WaterSourceLike` loses no engine field | `tools/registry/water.ts#sourceToEngine:92-108`; `water-rights.ts#WaterSourceLike:77-84` | source-verified | pass |

## Complete trace

- **Exposed.** One registry entry `get_water_status` at order 103, domain `water`, action `get_status`, phase `'*'`, no `available`/`prerequisite` gate, no placeholder — `tools/registry/water.ts:114-123`. Provider schema is generated from `TOOL_ARG_KEYS_BY_NAME.get_water_status` (generic identity/filter/paging keys); read-tool narrowing applies (`registry.ts:761-769`). `TOOL_REGISTRY` constructs a frozen `TOOL_BY_NAME` that throws on duplicates (`registry.ts:844-917`); `providerVisibleTools()` filters placeholders (`:962-969`). No duplicate/shadow registration of the catalog source or the status tool.
- **Reachable.** `availableToolsForState` (`:1053-1088`) keeps `get_water_status` in every phase; no domain, cash, inventory or certification gate. The catalog is attached via `ToolInvocationContext.catalog`; when absent the handler returns empty `sources` and `recommendedSourceId` is omitted (`water.ts:152-163,205-225`) — a graceful degraded read, not a hidden state.
- **Executed.** Handler maps every `context.catalog.water.sources` row into the `sources` array with `id`, `sourceType`, `reliabilityPct`, `availabilityFactor`, `reliableFlowLpm`, `capacityLpm`, `costCentsPerMl`, `settledCostCentsPerMl` and `recommended` (`water.ts:161-189`). Dispatcher validation/normalization: `normalizeToolArgKeys` mirrors `field_id`→`fieldId`/`source_id`→`sourceId` (`registry-types.ts:270-354`); `validateToolArgs` applies the closed schema (`dispatcher.ts:1361-1362`).
- **Effective.** Nothing is mutated. The read reveals `river_surface_right`'s identity and its drought curve exactly as the catalog defines: cutoff `0.35 + 0.25×0.5 = 0.475`, so at severity ≥0.475 `availabilityFactor = 0` and `capacityLpm = 0`, which `buy_water_right` treats as a hard rejection (`water.ts:410-424`).
- **Observable and recoverable.** `recommendedSourceId`, `recommendationBlocked.reason` and `enablingTool: buy_water_right` (`:208-219`) give the next action; `WATER_REJECTION_SENTENCES` covers refusal codes (`observe-alerts.ts:3313-3335`).
- **Settled and durable.** No state; the catalog is loaded per run from the checked-in JSON and hashed via bundle assembly (`lat.md/catalog-domains.md`).
- **Repeatable and economical.** Pure read, repeatable. No economy.

## Exact source symbols

`catalog/data/water/water.json` · `catalog/water.ts#loadWaterCatalog/#parseWaterCatalog/#waterSourceById/#waterSourceReliableFlowLpm/#waterSourceDroughtAvailability/#waterSourceCostCents/#waterSourceDailyCapacityLpm` · `catalog/schemas.ts#WaterSourceDefinitionSchema` · `tools/registry/water.ts#waterToolEntries#sourceToEngine` · `tools/registry/water.ts#waterToolEntries#waterToolEntries`.

## Gaps

Low `plannedMm`/`plannedAcres` schema drift is recorded as **RS-05** in `findings-and-fixes.md`. Discovery itself has no open finding.
