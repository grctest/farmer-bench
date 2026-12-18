# Stage 5 — Field condition and trafficability

**Stage verdict: Fully functional (technical).** Trafficability, live water stress, flux/erosion/runoff and the frost/hail microclimate are read before work is committed and published in `get_field_status`.

## Persona / evidence

Seed `1`, ruleset `realism_v1`, opening `standard`, horizon 365 days. Source-verified; no runtime probe.

## Complete trace

- **Public tools / schema:** `get_field_status` (fields `trafficable`, `trafficabilityReason`, `soilWaterMm`, `soilTempC`, `waterFilledPoreSpace`, `stoneLoad`, `fieldWaterBudget`, `weedRisk`); `manage_work_windows` (enable/read with `fieldId`), `irrigate_field`, `schedule_irrigation`, `set_field_microclimate`.
- **Registration / availability:** `get_field_status` phase `*`; `manage_work_windows` order 108.0, `enable`/`read`, read accepts `fieldId`; irrigation tools gated by `assertIrrigationOrderGates`.
- **Handler / engine:** `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` (404); `soilTrafficabilityReason` (466) freezes below 2 °C and saturates at ≥0.85 available-water fraction or ≥`TRAFFICABILITY_MAX_WFPS`; `isTrafficable` (684) delegates to it. `soil.ts#waterStress` (673) is the live soil path with callers in `agronomy.ts:1949` (`legacyWaterQuality`), `automation.ts:599` (irrigation timer), `spatial-nutrients-spray-health.ts:476`, `observability.ts:912`. `updateSoilWithFlux` (521) is the sole soil-water writer; `erosionLossKgHaPerYear` (1246), `runoffForField` (1394), `phosphorusPotassiumRunoffKgHa` (1435) are settlement readers.
- **Scheduler / gates:** `work-windows.ts#assessWorkWindow` combines smoke, lightning and trafficability into spray/harvest/outdoor verdicts with codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`, `OK` and enabling tool `manage_work_windows` / `install_tile`; `field-work.ts` refuses a closed spray/harvest window with `WORK_WINDOW_CLOSED`. `scheduler#autoResumeDecision` holds on trafficability with an enabling tool; `trafficOverride` permits forced work with priced mud wear/fuel.
- **Persisted state / invariants:** `FieldState.trafficable`, soil water/temperature/WFPS, `stoneLoad`, `microclimate`; bounds in `assertFieldChemicalState`/`assertDrainageState`.
- **Observation:** `get_field_status` publishes all of the above plus the advisory weed projection; `landRightsAdvisory` labels drainage/practice/seed quotes advisory-only with `noLedgerPosting`.
- **Microclimate:** `weather.ts#fieldWeatherProfileForField`, `fieldLocationFromId` (id-derived centroid), `hailSwathIntensity`/`hailDamageForField`, `frostPocketOffsetForProfile` feed a frost floor clamped to [-5.5,-0.5] °C via `agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `setFieldMicroclimate` persists a bounded `locationM`.

## Evidence matrix

| Claim | Source | Class |
|---|---|---|
| 0.85 water-fraction trafficability gate and frozen gate | `soil.ts#TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION`, `#soilTrafficabilityReason`, `#isTrafficable` | source-verified |
| `waterStress` is live (4 callers) | `soil.ts:673`; `agronomy.ts:1949`; `automation.ts:599`; `spatial-nutrients-spray-health.ts:476` | source-verified |
| Flux/erosion/runoff reach settlement | `soil.ts#updateSoilWithFlux/#erosionLossKgHaPerYear/#runoffForField/#phosphorusPotassiumRunoffKgHa` | source-verified |
| Field condition published before work | `observability.ts:588–639`; `work-windows.ts#assessWorkWindow`; `field-work.ts` | source-verified |

**Findings:** none specific to this stage.
