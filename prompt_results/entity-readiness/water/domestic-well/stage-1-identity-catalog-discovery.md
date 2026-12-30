# Stage 1 — Identity, catalog and discovery (`domestic_well`)

## Run context (fixed for every stage)

| Item | Value |
|---|---|
| Seed | `domestic-well-audit-01` |
| Ruleset | `standard` |
| Opening scenario | canonical opening, field `F-001` on parcel `home_place_40` (40 ac, features `home_yard`,`shed`,`hopper`) |
| Horizon | 365 days, four-phase clock |
| Evidence class | **source-verified** — no dispatcher probe was run |

## Scope

Verify the catalog identity of `domestic_well` (well, 150 LPM, 25 ML/yr, 92% reliability, 1.8 kWh/ML at 12¢/kWh), the duplicate-id guard, the reliable-flow and drought helpers, the `get_water_status` readout, and that the snake_case catalog row maps onto `WaterSourceLike` without losing a field.

## Trace matrix

| Gate item | Evidence | Class |
|---|---|---|
| Catalog row | `src/farmbench/catalog/data/water/water.json` `sources[0]` — `id: domestic_well`, `source_type: well`, `max_flow_lpm: 150`, `annual_limit_ml: 25`, `energy_kwh_per_ml: 1.8`, `energy_cost_cents_per_kwh: 12`, `reliability_pct: 92`, `provenance{estimate,low}` | source-verified |
| Schema | `src/farmbench/catalog/schemas.ts#WaterSourceDefinitionSchema` (`additionalProperties: false`) and `#WaterCatalogSchema`; `src/farmbench/catalog/validate.ts#validateCatalogValue` (Ajv strict) | source-verified |
| Loader + duplicate guard | `src/farmbench/catalog/water.ts#loadWaterCatalog` → `#parseWaterCatalog` rejects a duplicate `source.id` with `TypeError('water.sources[i].id duplicates ...')`; wired through `src/farmbench/catalog/loader.ts` (`loadWaterCatalog()` at the bundle build) and `#assertWaterReferences` (capacity/energy > 0) | source-verified |
| Lookup | `src/farmbench/catalog/water.ts#waterSourceById(catalog, 'domestic_well')` returns the row; consumed by `src/farmbench/tools/registry/water.ts#buy_water_right` and `#parityWellCapacityLpm` | source-verified |
| Reliable flow | `src/farmbench/catalog/water.ts#waterSourceReliableFlowLpm(source, reliabilityFactor)` = `clamp(reliabilityFactor,0,1) * max_flow_lpm`; rejects non-finite/negative factor. `domestic_well` at 0.92 → **138 LPM** | source-verified |
| Drought curve (catalog) | `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability`: well → `1 − 0.25·s`, reclaimed → `1 − 0.1·s`, surface → cutoff `0.35 + (1 − reliability)·0.5`. `domestic_well` at s=1 → **0.75** | source-verified |
| Daily capacity | `src/farmbench/catalog/water.ts#waterSourceDailyCapacityLpm` = `round(reliableFlow × droughtAvailability)` → 138 LPM at s=0, 103.5→104 at s=1 | source-verified |
| Catalog→engine mapping | `src/farmbench/tools/registry/water.ts#sourceToEngine` maps `source_type→sourceType`, `max_flow_lpm→maxFlowLpm`, `annual_limit_ml→annualLimitMl`, `energy_kwh_per_ml→energyKwhPerMl`, `energy_cost_cents_per_kwh→energyCostCentsPerKwh` onto `src/farmbench/engine/water-rights.ts#WaterSourceLike`. `reliability_pct` is not part of `WaterSourceLike` (it is consumed at purchase time to derive `capacityLpm`, never dropped silently) | source-verified |
| Exposure | `src/farmbench/tools/registry/water.ts#waterToolEntries` registers `get_water_status` once (order 103, domain `water`, action `get_status`, phase `*`, no `available` predicate, no prerequisite). `src/farmbench/tools/registry.ts#availableToolsForState` admits it in every phase | source-verified |
| Handler readout | `get_water_status` returns `water` (rights/wells/events), `rights[] { rightId, remainingLitres }`, `sources[] { id, sourceType, reliabilityPct, droughtSeverity, availabilityFactor, reliableFlowLpm, capacityLpm, costCentsPerMl, pumpEfficiency, settledCostCentsPerMl, recommended }`, `recommendedSourceId`, per-field `winterisation`, `burst`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `windowAdvice`, `projectedEnergyCostCents` | source-verified |

Concrete numbers: `costCentsPerMl = round(1 × 1.8 × 12) = 22`; `settledCostCentsPerMl = round((1.8/0.65)×12×100)/100 = 33.23`; purchase design capacity is the reliable flow 138 LPM, not the 150 LPM nameplate.

## Gate verdicts

- **Exposed** — pass. One registry entry; correct domain/phase; catalog-backed; no shadow registration.
- **Reachable** — pass. No domain prerequisite; visible from day 1 in M/A/E (and `*` for status).
- **Executed** — not a mutation stage; the readout is computed from state and the catalog passed in `ToolInvocationContext`.
- **Effective** — pass on identity; the drought factor shown is the catalog helper, which is the same curve the engine's `wellCapacityMm` composes (see Stage 5).
- **Observable and recoverable** — pass; source rows carry availability and recommended flag, and `recommendationBlocked` names `buy_water_right` when nothing qualifies.

## Notes / residual risk

- `src/farmbench/engine/water-rights.ts#droughtAvailabilityForSource` resolves the drought curve by **`source_type` lookup on the first matching catalog row**, not by the purchased source id. With today's two-row catalog this is identical to the helper above for `domestic_well` and `river_surface_right`, but it silently mis-curves a `reclaimed` right (there is no reclaimed catalog row, so it falls through to the well curve `1 − 0.25·s` instead of `1 − 0.1·s`). Recorded as DW-06 (Low).
- `get_water_status` does not call `normalizeWater`, so at the start of a new crop year `usedMl`/`remainingLitres` are read straight from persisted state until something else resolves the field. Recorded under Stage 12 / DW-03.
