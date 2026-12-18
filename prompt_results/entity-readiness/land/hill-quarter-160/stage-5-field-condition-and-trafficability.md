# Stage 5 — Field condition and trafficability (`hill_quarter_160`)

**Stage verdict: Fully functional.** The live soil path computes water stress and trafficability; the C-class slope/erosion and P/K runoff helpers are wired into agronomy, the Night and the observation tools, and the field condition is published in `get_field_status` before work is committed.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `isTrafficable`/`soilTrafficabilityReason` gate field work | source-verified | `soil.ts#isTrafficable:684`, `#soilTrafficabilityReason:466-476`; `registry-work-orders.ts:1061`, `registry-work-order-planting.ts:886` |
| `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and WFPS ceiling 0.75 | source-verified | `soil.ts:404,412` |
| `waterStress` live path in `soil.ts` reaches agronomy quality | source-verified | `soil.ts#waterStress:673-680`; `agronomy.ts:1949` |
| `updateSoilWithFlux` sole soil-water writer, reads tile drainage | source-verified | `soil.ts#updateSoilWithFlux:521-665`; `agronomy-field-weather.ts:312-319` |
| `erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` reach yield/debit | source-verified | `agronomy.ts:1509,1534`; `observability.ts:2536-2560` |
| `slopePctForField`/`coverFractionForField`/`runoffForField` are current erosion authorities | source-verified | `soil.ts:1373-1427`; `agronomy-field-weather.ts:81,158,300,356`; `automation.ts:351` |
| Hail/frost-pocket microclimate published in field status | source-verified | `observability.ts:706-707`; `engine/frost-pocket-math.ts`; `FieldState.microclimate:261` |
| Field condition published in `get_field_status` | source-verified | `observability.ts:588-706` |

## Complete trace

- **Public tool/action + exact schema.** `get_field_status`, `get_erosion_status`, `get_soil_report` and `get_weather_status` (domain `observe`, phase `*`, generated closed schemas accepting `fieldId`/`field_id` and paging args). Work-order tools (`plant_field`, `till_field`, `apply_lime`) admit `fieldId`, `trafficOverride`, etc. but `trafficOverride` cannot reset the soil's wetness (`registry-work-orders.ts:1061` applies `isTrafficable(field.soil) || trafficOverride` only as a caller override with recorded consequences).
- **Registration and availability predicate.** Single registrations; read tools always admitted, field-work tools `M/A/E` with machinery/crew gates. No hidden prerequisite for hill quarter.
- **Handler.** `get_field_status` builds a row with `trafficable`, `soilWaterMm`, `soilTempC`, `waterFilledPoreSpace`, `trafficabilityReason` from `soilTrafficabilityReason`, `stoneLoad`, `compaction`, `erosionLossKgHa`, `hailDamagePct`, `hailReplantRecommended` (`observability.ts:588-707`). `get_erosion_status` computes `slopePctForField(field)` and `coverPct` from the same helpers used by the engine (`observability.ts:2531-2560`).
- **Engine mutation.** `updateSoilWithFlux` advances water/temperature/N pools one tick using precipitation, ET0, infiltration, drainage and tile capacity (`soil.ts:521-665`). `applyErosionSoilDebit` persists N/P/K/organic-matter loss; `erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` supply the rates. `waterStress` feeds `legacyWaterQuality` in agronomy (`agronomy.ts:1949`).
- **Scheduler/Night caller.** `createAgronomySystem` runs the per-tick field pass and reads `isTrafficable`, `waterStress`, erosion and drainage relief (`agronomy.ts:124-142,1459,1509,1534,1823,1949,2019`). Night `automation.ts` computes `runoffForField` and `waterStress` for moisture/contamination effects (`automation.ts:351,599`).
- **Persisted state and invariants.** `FieldState.soil`, `compaction`, `deepCompaction`, `erosionLossKgHa`, `residueKgHa`, `microclimate`, `rainMmLast24h/48h`, `seasonPrecipMm`, `drainage`. `assertSoilState` and `assertStateInvariants` bound these fields.
- **Observation/alert.** `soilTrafficabilityReason` returns `frozen` (<2 °C), `saturated` (plant-available water ≥0.85 or WFPS ≥0.75) or `trafficable` (`soil.ts:466-476`), and the reason string is published. `get_field_status` publishes `hailDamagePct`/`hailReplantRecommended`; `Engine-support.md#Spatial readers` documents zone/pen alerts via `zoneBriefingAlerts`.
- **Ledger/NAV settlement.** No direct cash posting for condition; effects reach NAV through the soil-quality bucket (Stage 4), crop yield loss at harvest and crop-insurance/*prevented-planting* paths where applicable.
- **Exact symbols.** `soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `#TRAFFICABILITY_MAX_WFPS`, `#waterStress`, `#updateSoilWithFlux`, `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa`, `#slopePctForField`, `#coverFractionForField`, `#runoffForField`; `observability.ts:639,675,706`.

## Caveat

The C class is the catalog's only erosion signal on this parcel (`features: []`, no explicit slope row), so `slopePctForField` infers 6% from the `C` prefix. That is state-derived and deterministic, but the pre-acquisition auction read does not publish it (HQ-03); after acquisition `get_field_status`/`get_erosion_status` do.
