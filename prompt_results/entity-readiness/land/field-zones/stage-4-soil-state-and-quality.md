# Stage 4 — Soil state and quality (zoned ground)

**Verdict: Partially functional** [source-verified].

`soil.ts` publishes all named helpers (`SOIL_TEXTURES:27`, `SOIL_NITROGEN_BASELINES:103`, `createSoil:191`, `fieldCapacityMmForTexture:265`, `wiltingPointMmForTexture:270`, `applyLime:733`, `phQualityFactor:754`, `nutrientSufficiency:818`, `nutrientMassBalance:1015`, `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85:404`) and they reach biological yield through the agronomy/crop-nutrient tick (`agronomy.ts:2019` `phQualityFactor`, `:1949` water stress; `crop-nutrients.ts:261` `nutrientSufficiency`; `nutrient-demand.ts:772` `phQualityFactor`). `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE = 8_000:406` is a live NAV adjustment with a 0.5–1.1 clamp and compaction (0.2), deep-compaction (0.08) and stone (0.15) write-downs in `environmentalQualityBreakdown:569-626`, reached by `computeNav → collectRawSums:823`.

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Soil truth reaches biological yield | `soil.ts#createSoil`, `#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#phQualityFactor`, `#nutrientSufficiency`, `#nutrientMassBalance` | `agronomy.ts:2019,1949`; `crop-nutrients.ts:261`; `nutrient-demand.ts:750,772`; `agronomy-field-weather.ts:319` `updateSoilWithFlux` | source-verified |
| Lime changes soil pH | `soil.ts#applyLime` (`:733`) | `crop-zone-commit.ts#applyLimeToZones` path; `crops.md` lime tool parity | source-verified |
| 8,000¢/acre, 0.5–1.1 clamp, write-downs | `scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE:406`, `environmentalQualityBreakdown:579-626` | `environmentalQualityCents:758-763`, `collectRawSums:823`, `computeNav:1032` | source-verified |
| Per-zone soils are persisted and used by zone effects | `field-state.ts#FieldState.zoneSoils:163`, `crop-zone-commit.ts:321,1181,1504-1523,1544,1635-1650`, `spatial/grid-tick.ts#zoneSoilRowsForField:695-721` | zoned fertilize/lime/manure/irrigate reads and writes `zoneSoils[zone.id]` | source-verified |
| **Zonal soil does not feed the NAV soil-quality bucket** | `environmentalQualityBreakdown` iterates `state.fields[].soil` only (`:580-583`); `field-zones.ts#rollupSoilWeighted:197-241` has no caller outside its own file | `createFieldZones` copies `field.soil` into each zone (`:515`); `scenario.ts#openingZoneSoilsForField:381-407` offsets P/K "without touching the field mean" | source-verified |

## Complete trace

- **Public tool + schema.** `apply_lime`, fertilizer/VRA tools and `get_field_status` expose soil; zone-specific entries route through work-order tools (`registry-work-order-lime.ts`, `observability-variable-rate.ts#variableRateApply`). `define_management_zones` can supply `soilClass` per zone (`advanced-systems.ts:2683`).
- **Registration + availability.** `TOOL_REGISTRY` (`registry.ts:844`), `providerVisibleTools` (`:968`), `availableToolsForState` (`:1054`); zone soil entries are additive and absent under `standard`.
- **Handler.** `crop-zone-commit.ts` case handlers for `fertilize`, `spray`, `irrigate_run` and lime read `field.zoneSoils?.[zone.id] ?? field.soil` and write the updated soil back into `zoneSoils` (`:1181`, `:1520`, `:1635-1650`).
- **Engine mutation.** `soil.ts#applyNutrients`/`#applyLime`/`#updateSoilWithFlux` are pure soil transforms; their results are written into the immutable `FarmState`. The grid tick mirrors `zoneSoils` pH/OM into rasters (`grid-tick.ts:996-1029`) for cell kernels.
- **Scheduler/Night caller.** `agronomy.ts` per-tick soil/quality settlement; `agronomy-field-weather.ts:319` quarter-day flux; Night `drainageNightEffects` is advisory on drainage depth (`:327-329` comment).
- **Persisted state + invariants.** `FieldState.soil` and `zoneSoils`; `assertStateInvariants` validates state shape; `gridLiveChecksum` hashes live raster bytes so a dropped zone write is visible (`spatial-realism.md#Grid truth`).
- **Observation/alert.** `get_field_status` publishes soil quality/trafficability and (for zoned fields) per-zone rows; `nutrientSufficiencyBand` and `observe-alerts.ts` surface sufficiency bands.
- **Ledger/NAV.** `environmentalQualityBreakdown` adds `acres * 8_000 * (qualityFactor - 1)` using **field-level** soil; zoneSoils are not read by scoring.
- **Exact source symbol set.** `soil.ts:27,103,191,265,270,404,466,521,673,684,733,754,818,1015,1246,1435`; `scoring.ts:406,569-626,758,823,1032`; `field-zones.ts:197-241,463-525`; `scenario.ts:381-435`; `crop-zone-commit.ts:321,1181,1504-1650`; `grid-tick.ts:695-721,996-1029`.

**Finding ZONE-F (Medium):** the live NAV adjustment for zoned ground prices only the whole-field mean soil; `rollupSoilWeighted` is unwired, so per-zone lime/nutrient improvements (persisted in `zoneSoils`) cannot change zonal NAV. See `findings-and-fixes.md`.
