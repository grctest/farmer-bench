# Stage 1 - Identity, catalog and discovery

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; no seed, ruleset, opening scenario or horizon was exercised. Runtime behavior is **not re-probed**.

## Intended reality

`barley` is a first-class catalog crop with id `barley`, display name `Barley (spring type)`, a GDD basis
of 4/28 C and 1,100 C-days, a Mar 20-Apr 25 planting window (optimum Mar 25-Apr 10), a Jul 5-Aug 10
harvest window, a 95 bu/ac yield ceiling, a 450¢/bu feed-bid reference and 80 lb/ac nitrogen reference.
Its stubble, storage-sensitive and straw-yielding flags must be live branches, the malting programme must
resolve through the specialty programme terms, and its grain-handling profile must publish the moisture
and test-weight bands.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| `barley` is a published catalog id | `src/farmbench/catalog/schemas.ts#CROP_IDS` (barley at index 10) | source-verified |
| The catalog loads it | `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` (delegates to `isCatalogCropId`) | source-verified |
| Catalog identity and windows | `src/farmbench/catalog/data/crops/barley.json` (`id`, `name`, `gdd`, `planting.window`, `planting.optimal_window`, `harvest.window`) | source-verified |
| 90 lb/ac seed rate and 0.85 stand fraction load | `barley.json` `planting.seed_rates`, `typical_final_stand_fraction`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (reads only `seed_rates`) | source-verified |
| FS25 reference rate is advisory only | `src/farmbench/tools/registry/observability.ts#getCropGuide` (`fs25ReferenceNote: 'provenance-only FS25 rate; not used for planted population'`); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (`seedRateAdvisory.advisoryOnly`) | source-verified |
| `stubble_crop` is a live branch | `src/farmbench/engine/crop-completion-harvest.ts` (`isStubbleCrop` -> `STUBBLE_RESIDUE_FRACTION`), `src/farmbench/engine/crop-zone-commit.ts` | source-verified |
| `storage_sensitive` is a live branch | `src/farmbench/catalog/crops.ts#isStorageSensitiveCrop` -> `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` (1.5x aging) and `src/farmbench/engine/market-system.ts` | source-verified |
| `straw_yielding` is a live branch | `src/farmbench/engine/crop-completion-harvest.ts` (`recoveredStrawKg` -> straw lot), `src/farmbench/engine/crop-zone-commit.ts` | source-verified |
| Malting programme resolves | `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`programmeId: 'malting_barley'`, `approvedSkuIds: ['seed-barley']`, `premiumCentsPerBu: 150`) | source-verified |
| Grain profile | `catalog/data/grain-handling.json` barley: typical 16-20%, ideal 12.5-13%, safe 12-13%, severe 15%, test weight 48, drying gate 13.5% | source-verified |
| Discovery surface | `src/farmbench/tools/registry/observability.ts#getCropGuide` (window, stages, aliases, moisture gates, soil-temp gates), `#getFieldStatus` (stand, stage, projected moisture, projected protein) | source-verified |

## End-to-end trace

- **Public tool/action:** `get_crop_guide` (`observe` domain, order 7.5, phase `*`) and `get_field_status`
  (order 1.5, phase `*`).
- **Schema/registration/availability:** `observabilityToolEntries` in
  `src/farmbench/tools/registry/observability.ts`; both are read-only and always available.
- **Handler:** `getCropGuide` reads `findCropDefinition(context.catalog.crops, crop)`; `getFieldStatus`
  reads the field stand and the barley protein projection.
- **Engine mutation:** none - read-only.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** the guide publishes `barleyNote` ("vegetative=tillering and flowering=heading;
  16-20% field moisture, 12.5-13% ideal, 15% severe gate") and spring-grain stage aliases; the field status
  publishes `projectedGrainProteinPct` and `projectedGrainProteinHint` with enabling tools.
- **Ledger/NAV settlement:** none.

## Discrepancies

None at this stage. The FS25 seed-rate provenance is correctly advisory: no planted population reads it.
