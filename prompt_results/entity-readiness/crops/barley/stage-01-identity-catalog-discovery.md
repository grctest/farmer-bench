# Stage 1 — Identity, catalog and discovery

## Scope

Catalog ID `barley`, display name `Barley (spring type)`. Verify loading via
`loadCropCatalog`/`findCropDefinition`, membership in `CROP_IDS`, exposure via
`get_crop_guide` and `get_field_status`, live `stubble_crop` /
`storage_sensitive` / `straw_yielding` branches, the `malting_barley` specialty
programme, the grain-handling profile, the 90 lb/ac seed rate and 0.85 final
stand, and the `fs25_reference` seed-rate provenance.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | `src/farmbench/catalog/data/crops/barley.json`; `CROP_IDS` in `catalog/schemas.ts`; `grain-handling.json` profile for `barley`; `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` `malting_barley`; `get_crop_guide`, `get_field_status`, `get_storage_status` entries in `tools/registry/observability.ts`. |
| Reachable | pass | `loadCropCatalog` loads the JSON (`catalog/loader.ts`); `findCropDefinition` resolves by id; seed population resolves in `seedPopulationForCrop`. |
| Executed | pass (source) | `findCropDefinition` called from field/storage reads; `seedPopulationForCrop` called in planting work-order planning and `w3-read-tools.ts`. |
| Effective | pass | Flags consumed: `crop-completion-harvest.ts` (`stubble_crop` residue, `straw_yielding` straw recovery), `drying.ts` + `crop-quality.ts` (`storage_sensitive` shrink/age multipliers). Malting programme resolves to live contract terms (`premiumCentsPerBu: 150`). |
| Observable | pass | `get_crop_guide` returns window/optimal/harvest dates, `finalPlantingDay` (`cropGuide`), GDD target, base price and safe-storage moisture; `get_field_status` returns stand stage/GDD/protein projection. |
| Settled / durable | pass | Catalog data is static; `fs25_reference_seed_rate` is stored but `seedPopulationForCrop` reads `planting.seed_rates` (90 lb/ac) — the canonical population is not overridden. |
| Repeatable / economical | not probed | No fixed-seed run. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | `get_crop_guide` (`tools/registry/observability.ts`, order 7.5, phase `*`), `get_field_status` (order ~? observe domain), `get_storage_status`, `get_specialty_terms` |
| Schema | `catalogCrop.id`, `grainHandling` profile, `specialtyProgrammeTerms`; seed band via `seedPopulationBandFor` |
| Registration | `tools/registry/observability.ts` crop-guide entry; `registry.ts` single entry per name |
| Availability | phase `*`; opening state readable |
| Handler | pure catalog read; no mutation |
| Engine mutation | none (catalog identity) |
| Scheduler / Night | none |
| Persisted state | catalog JSON only; `field.cropStand.cropId` |
| Observation | `get_crop_guide` output, `get_field_status` crop block |
| Ledger / NAV | none |
| Evidence | `source-verified` |

## Checks and outcomes

- `barley` present in `CROP_IDS` and the catalog JSON; name `Barley (spring type)`.
- GDD 4/28 °C, 1,100 °C-days, `vernalization_included: false`; planting Mar
  20–Apr 25 (optimum Mar 25–Apr 10); harvest Jul 5–Aug 10; base feed bid 450 ¢/bu;
  N reference 80 lb/ac.
- Grain profile: typical harvest 16–20%, ideal 12.5–13%, drying gate 13.5%,
  severe gate 15%, safe storage 12–13%, test weight 48 lb/bu.
- Seed rate 90 lb/ac and `typical_final_stand_fraction` 0.85 load through
  `seedPopulationForCrop`; `fs25_reference_seed_rate` 265 L/ha is separate and
  does not override the canonical population. Provenance is `fs25_reference`
  (`low`, `catalog/data/crops/barley.json` provenance.fs25_seed_rate).
- `malting_barley` resolves through `SPECIALTY_PROGRAMME_TERMS` with protein
  9–12.5%, moisture ≤13.5%, germination ≥95%, premium 150 ¢/bu; the `malting`
  grade is defined in `GRADE_DISCOUNTS` (rate 0).
- `straw_yielding` creates a straw lot at harvest; `stubble_crop` sets residue;
  `storage_sensitive` accelerates shrink/age.

## Findings

None new in this stage. Metadata issues are F-06 (value-factor formula) and
F-08 (plan/spec and stage-name drift).
