# Stage 11 — Storage: no grain storage, residue by condition

**Result: partially functional** (no grain bin path exists for a cover_mix lot, and
residue/N effects persist on whole-field termination; the companion and forage
paths convert biomass into a stored/sold product instead of surface residue).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| `cover_crop` handling profile: all moisture, storage and test-weight fields null | `src/farmbench/catalog/data/grain-handling.json` cover_mix profile; `src/farmbench/catalog/grain-handling.ts` | source-verified |
| `harvestToInventory` refuses cover_crop lot | `src/farmbench/engine/harvest.ts#harvestToInventory` (lines 808–816) | source-verified |
| Residue persisted on termination | `src/farmbench/engine/crop-operations.ts#applyCoverTermination` (`residueKgHa += biomass × 0.6`); `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified |
| Weed-seedbank factor on returned residue | `src/farmbench/engine/soil.ts#residueFateWeedSeedbankFactor` (0.85 returned / 1 removed), `#residueFateCreditForBiomass` — ADVISORY, not threaded by public tools | source-verified |
| `advanceStoredCropQuality` ages grain/forage/produce/flower lots | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (line 1264); grain shrink/mycotoxin in `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#mycotoxinRiskIndex`, `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare`, `#siloHeatingRisk` | source-verified |
| Bale lot stored as `forage` with moisture/quality | `src/farmbench/engine/forage.ts#baleForage` (`handlingClass: 'forage'`, `storageQuality.moisturePct`) | source-verified |

## Complete trace

- **Exposed/Reachable:** no `store_grain`/`store_root_crop` path accepts cover_mix;
  the handling profile has no safe-moisture band, so the guarantee is structural.
- **Executed/Effective:** whole-field `terminate_cover` adds 60% of standing biomass
  to `residueKgHa` and multiplies `weedSeedbank` by 0.85; `terminateIntercrop` adds
  the residue but does **not** touch the seedbank (CM-02). Crop-residue decay is
  handled by the generic residue/N pool path, not a grain quality clock.
- **Settled/durable:** residue and soil N persist across ticks/year boundaries;
  `advanceStoredCropQuality` never sees a cover_crop lot because none is minted.
- **Defect:** the forage seam stores cover-mix biomass as a `hay` lot with a
  moisture band and a market value (CM-01), which is exactly the "store a cover
  mix as grain/product" pattern the prompt says is a defect.

## Findings

- **CM-01 (Critical, shared with stages 9/10):** cover biomass is stored and sold
  as hay rather than returned as residue.
- **CM-02 (High, shared):** companion termination does not apply the weed/residue
  condition effects uniformly.
- `safeStorageMoisture`, `mycotoxinRiskIndex`, `binMixingSpoilageShare` and
  `siloHeatingRisk` are explicitly null/not applied to the `cover_crop` handling
  class — correct, and not a finding.
