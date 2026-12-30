# Stage 1 — Identity, catalog and discovery

**Stage verdict:** Fully functional (catalog identity and discovery). Two Low drift notes apply
to fields read by later stages (F-01/F-02), not to the identity surface itself.

## What an agent can do here

`get_crop_guide({ crop: 'alfalfa' })` and `get_field_status` expose the alfalfa identity, window,
cuts, GDD basis, null nitrogen fields and hay handling profile. `plant_field` accepts `cropId:
'alfalfa'` because `CROP_IDS` contains it.

## Public tool/action and schema

| Tool | Action | Registry location | Phase / domain |
|---|---|---|---|
| `get_crop_guide` | `get_crop_guide` | `src/farmbench/tools/registry/observability.ts:1824` | `'*'`, `observe` |
| `get_field_status` | `get_field_status` | `src/farmbench/tools/registry/observability.ts:504` | `'*'`, `observe` |
| `plant_field` | `plant` | `src/farmbench/tools/registry/field-work.ts:255` | `'*'`, `field_work` |

Both observation entries take `crop` / `cropId` (see `input-schema-fallbacks.json` for the
exported alias set) and are registered exactly once. Schemas are exported through
`src/farmbench/tools/registry.ts#exportToolSchemas`.

## Registration and availability predicate

- `src/farmbench/catalog/schemas.ts#CROP_IDS` contains `'alfalfa'` (line 58). `isCatalogCropId`
  gates `findCropDefinition`, so no non-catalog id can alias the row.
- `src/farmbench/catalog/crops.ts#loadCropCatalog` scans `catalog/data/crops/*.json`, validates
  filename↔id, and calls `parseCropCatalog` (with `assertCanonicalGddUnits`).
- `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS` includes `'alfalfa'`; `isSpecialtyCrop`
  reads it and drives specialty guidance.
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` contains the
  `premium_alfalfa` identity-preserved hay programme; `get_crop_guide` filters it by
  `programmeId.includes('alfalfa')`.
- `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` resolves the 200,000
  seeds/lb row; the published band is 1,500,000–6,000,000 seeds/ac, so 17.5 lb/ac ≈ 3.5M seeds/ac
  is inside the band.

## Handler → engine mutation

This stage is read-only; no engine mutation. `get_crop_guide` reads the loaded catalog through
`context.catalog`; `get_field_status` reads `field.cropStand` and the catalog.

Published alfalfa identity (`src/farmbench/catalog/data/crops/alfalfa.json`):

| Field | Value | Evidence |
|---|---|---|
| `id` / `name` | `alfalfa` / `Alfalfa (perennial forage)` | source-verified |
| `gdd` | base 5, upper 30, `to_maturity_c_days` 1000, `basis: 'per_cut'` | source-verified |
| `planting.window` | Aug 10 – Sep 10, `optimal_window: null` | source-verified |
| `planting.seed_rates` | 17.5 lb/ac | source-verified |
| `planting.typical_final_stand_fraction` | 0.5 | source-verified |
| `planting.fs25_reference_seed_rate` | 25 L/ha (provenance only) | source-verified |
| `harvest` | `kind: 'months'`, `months: [5, 6, 8, 9]` | source-verified |
| `yield_ceiling` | 6 t/ac | source-verified |
| `nitrogen_credit_lb_ac` / `nitrogen_reference_lb_ac` | `null` / `null` | source-verified |
| `base_price` | 15,000 ¢/t (`spot_reference`) | source-verified |

Hay handling profile (`src/farmbench/catalog/data/grain-handling.json:204`):

| Field | Value |
|---|---|
| `handling_class` | `hay` |
| `typical_harvest_moisture_pct` | 20–30% |
| `ideal_harvest_moisture_pct` | 14–16% |
| `safe_storage_moisture_pct` | 15–18% |
| `elevator_severe_moisture_pct` | 22% |
| `short_term_holding_hours` | 24–48 h |

## Observation and read-back

- `get_crop_guide` publishes `catalogDetail` (`harvestMonths: [5,6,8,9]`, `gdd`, `seedRates`,
  `typicalFinalStandFraction`, `fs25ReferenceSeedRate`, `nitrogenCreditLbAc: null`,
  `nitrogenReferenceLbAc: null`, `specialtyProgrammes: [premium_alfalfa]`, `handlingProfile`) and
  `cropGuide` (`finalPlantingDay: 250`, `basePrice`, `safeStorageMoisturePct: 18`,
  `specialtyCrop: true`).
- `get_field_status` publishes the alfalfa stand block: `standAgeYears`, `standAgeFactor`,
  `expectedCutsPerYear`, `standLifeYears`, `cutIndex`, `forageStage`, plus the generic
  `gddAccrued`, `crop.stage`, and the water-stress/ET diagnostics.

## Evidence matrix

| Requirement | Code symbol | Evidence class | Result |
|---|---|---|---|
| Catalog loads alfalfa | `loadCropCatalog`, `findCropDefinition` | source-verified | pass |
| `CROP_IDS` includes alfalfa | `schemas.ts#CROP_IDS` | source-verified | pass |
| GDD per-cut 5/30/1000 | `alfalfa.json#gdd` | source-verified | pass |
| Four harvest months published | `alfalfa.json#harvest.months` | source-verified | pass (not gated — F-01) |
| N credit + reference null | `alfalfa.json` | source-verified | pass |
| `final_planting_days` 250 | `timing-curves.ts#FINAL_PLANTING_DAYS` | source-verified | pass |
| `SPECIALTY_CROP_IDS` live | `catalog/crops.ts#SPECIALTY_CROP_IDS` | source-verified | pass |
| 17.5 lb/ac, 0.5 stand fraction, 25 L/ha | `alfalfa.json`, `seed-populations.ts` | source-verified | pass |
| Hay profile 20–30 / 14–16 / 15–18 / 22 | `grain-handling.json` | source-verified | pass |
| `get_crop_guide` exposure | `registry/observability.ts#observabilityToolEntries` | source-verified | pass |
| `get_field_status` alfalfa block | `registry/observability.ts` | source-verified | pass |

## Gaps carried forward

- F-01: the four harvest months are published but not enforced by the harvest gate.
- F-02: the 1,000 °C-day per-cut target cannot place re-maturation inside those four months.
