# Stage 1 — Identity, catalog and discovery

**Outcome:** fully functional (source-verified). `sorghum` loads as "Sorghum (millet)"
with its own GDD basis, seed population, yield ceiling, spot price, flags and grain
profile. The explicit shallow `WATER_STRESS_KY.sorghum = 0.65` is selected for the crop
and consumed live.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Catalog ID `sorghum`, display name `Sorghum (millet)` | source-verified | `catalog/data/crops/sorghum.json`; `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | pass |
| `CROP_IDS` includes `sorghum` | source-verified | `catalog/schemas.ts#CROP_IDS` | pass |
| Seed population 70,000 seeds/ac, final-stand fraction 0.85 | source-verified | `sorghum.json` (`planting.seed_rates`, `typical_final_stand_fraction`); `catalog/seed-populations.ts#seedPopulationForCrop` → 70,000 planted / 59,500 final; band 40,000–150,000 | pass |
| `seedPopulationForCrop` does not collapse sorghum to corn | source-verified | `seed-populations.ts#SEED_BUSHEL_CROP.sorghum = 'sorghum'`; `core/units.ts#BUSHEL_WEIGHT_POUNDS.sorghum = 56` | pass |
| Flags `stubble_crop`, `storage_sensitive` | source-verified | `sorghum.json` `flags` | pass |
| GDD basis base 10 / upper 38 / 1,300 °C-days, season basis, no vernalization | source-verified | `sorghum.json` `gdd`; `crop-completion.ts` passes `upperTempC: crop.gdd.upper_c` into `createCropStand` | pass |
| Yield ceiling 110 bu/ac, spot 450¢/bu, N reference 100 lb/ac | source-verified | `sorghum.json` `yield_ceiling`, `base_price`, `nitrogen_reference_lb_ac` | pass |
| Variety row `sorghum-1300gdd` resolves at 1,300 GDD | source-verified | `engine/varieties.ts#VARIETIES` (`sorghum-1300gdd`), `#varietiesForCrop` | pass |
| `get_crop_guide` exposes window, stages, GDD target, final planting day | source-verified | `tools/registry/observability.ts` `get_crop_guide` (lines ~1830–1920; `finalPlantingDay` emitted for sorghum) | pass |
| `get_field_status` exposes window, stage, predicted flowering, stress, next tool | source-verified | `tools/registry/observability.ts` (lines ~940–1010) | pass |
| `WATER_STRESS_KY.sorghum = { overall: 0.65 }` explicit | source-verified | `engine/yield.ts#WATER_STRESS_KY` (line ~211) | pass |
| `waterStressCropIdFor('sorghum') === 'sorghum'` | source-verified | `engine/yield.ts#waterStressCropIdFor` (line ~240) | pass |
| 0.65 flatter than corn's 1.3 overall / 1.5 VT_R1 | source-verified | `WATER_STRESS_KY.corn` | pass |
| Ky consumed live (not a dead entry) | source-verified | `engine/agronomy.ts#etWaterQualityFactor` → `#etWaterQualityCounterfactual` → `#waterStressKyDiagnostics`; called per tick at `agronomy.ts` lines ~1979/1988 | pass |
| Grain handling profile for sorghum | source-verified | `catalog/data/grain-handling.json` sorghum profile (56 lb/bu, 13–13.5% safe, 18% severe); `drying.ts#grainHandlingCropIdFor` returns crop id unchanged | pass |
| No alias collapses sorghum into corn | source-verified | `grainHandlingCropIdFor` only aliases `corn_early`; `waterStressCropIdFor` maps only `corn`/`corn_early` to `corn` | pass |

## End-to-end trace

- **Tools**: `get_crop_guide` (bulletin), `get_field_status` (field read), `get_observation`.
- **Handler**: `catalog/crops.ts#loadCropCatalog` parses `sorghum.json`; bundle assembly
  validates the crop id against `CROP_IDS` and asserts the seed population in
  `seed-populations.ts#assertSeedPopulations`.
- **Engine mutation**: `crop-completion.ts` opens a stand with `gddTarget` clamped around
  the catalog 1,300, `baseTempC = 10`, `upperTempC = 38`; `agronomy.ts` prices the ET
  deficit from the 0.65 Ky curve.
- **Scheduler/Night**: per-tick agronomy pass advances the stand; no separate sorghum
  Night path.
- **Persisted state**: field crop stand (`cropId: 'sorghum'`), catalog row loaded into
  the run's `catalog` bundle.
- **Observation**: `get_crop_guide` publishes planting window May 15–Jul 5, optimum
  May 25–Jun 20, harvest Sep 15–Oct 31, GDD stages and the day-170 final planting day;
  `get_field_status` publishes `waterStressKy` (0.65) and `kyStageFallback: false`.
- **Ledger/NAV**: none at identity/discovery.
- **Invariants**: `assertSeedPopulations` at load; `assertStateInvariants` on run state.

## Findings

- No sorghum-specific defect. The 0.65 entry is explicit and live, so the advertised
  drought hedge is not a missing-entry fallback.
