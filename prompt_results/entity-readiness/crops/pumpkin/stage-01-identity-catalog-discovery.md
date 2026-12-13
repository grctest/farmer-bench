# Stage 01 - Identity, catalog and discovery

**Verdict: Fully functional.** The catalog identity, seed population, strongest pollination flag, contract gate, day-160 deadline and produce holding profile all resolve.

## Claim under test

Catalog ID `pumpkin`, display name `Pumpkins`, `pollination_dependent` flag driving the strongest pollination effect, `CONTRACT_GATED_CROPS` membership, `final_planting_days = 160`, and a produce profile (85-90% fruit water, 80-85% ideal holding moisture, 10-13 C at 70-75% RH, 7-14 day holding, chilling below 10 C) rather than a grain fall-through.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Catalog row / display name | Present | `catalog/data/crops/pumpkin.json` - `id: "pumpkin"`, `name: "Pumpkins"` | source-verified |
| Loader resolves | Live | `catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | source-verified |
| `CROP_IDS` includes it | Live | `catalog/schemas.ts#CROP_IDS` | source-verified |
| 1.5 lb/ac seed population | Live | `seed-populations.ts#seedPopulationForCrop` -> 1.5 x 3,500 = 5,250 seeds/ac, band 2,500-12,000, accepted; asserted at catalog load | source-verified |
| Strongest pollination effect | Live | `pumpkin.json` `pollination_effect: "strong"`; `bees.ts#CROP_POLLINATION.pumpkin = [1 hive/ac, sensitivity 1]`, the highest sensitivity band | source-verified |
| Contract gate | Live | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `pumpkin` (`CONTRACT_GATED_CROPS` alias); `CONTRACT_SALE_STRICT_CROPS` also includes it | source-verified |
| Final planting day 160 | Present | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.pumpkin = 160`; `finalPlantingDayForCrop('pumpkin')` = 160 (no RMA profile) | source-verified |
| Produce profile | Present | Grain handling pumpkin: `handling_class: "produce"`, typical harvest moisture 85-90, ideal 80-85, safe storage 10-13 C / 70-75% RH, short-term holding 168-336 h (7-14 days), test weight null, notes "Below 10 C there is chilling-injury risk" | source-verified |
| Chilling ceiling | Live | `crop-quality.ts#PUMPKIN_CHILLING_INJURY_MAX_C = 10`; `produceHoldingLoss` writes `chillingPct` and grade `chilled` for pumpkin below 10 C | source-verified |
| Discovery `get_crop_guide` | Live | Publishes window, GDD target, stages, and `oilseedPollination`-style prose (produce handling notes) | source-verified |
| Discovery `get_field_status` | Live | Stage, GDD, population, predicted flowering, pollination at flowering, produce holding state | source-verified |

## Trace

- Tools: `get_crop_guide`, `get_field_status` (observe, phase `*`) - read-only projections.
- Registration: `tools/registry/observability.ts#observabilityToolEntries`; `TOOL_BY_NAME` rejects duplicates.
- Seed population: `seed-populations.ts#seedPopulationForCrop` (band guardrail).
- Holding profile: `crop-quality.ts#produceHoldingProfileForCrop` from the grain-handling catalog.

## Notes

- The 3,500 seeds/lb pumpkin count row is `estimate/low`, a population guardrail rather than a calibrated seed count.
- Pumpkin carries only the `pollination_dependent` flag; it is not a stubble or storage-sensitive flag crop, so the generic residue path applies.
