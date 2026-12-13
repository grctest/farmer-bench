# Stage 1 - Identity, catalog and discovery

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Catalog id `sugar_beet`, display name `Sugar beets`, GDD 4.4/30 C with 1,550 C-days and no vernalization,
window Mar 25-Apr 30 (optimum Apr 1-20), harvest Sep 20-Nov 15, 35 t/ac ceiling, 4,800¢/t cooperative
contract estimate and 150 lb/ac N reference. The `root_crop` flag and contract/specialty memberships must be
live; final planting day 130; the root profile must be present (75% moisture, 10-30 day clamp holding with
frost protection). 55,000 seeds/ac at a 0.65 stand fraction must load, and the 1,550 C-days / 4 C base must
be shown to the agent.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Catalog id and name | `catalog/data/crops/sugar_beet.json`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition` | source-verified |
| GDD, windows, ceiling, price, N reference | `sugar_beet.json` | source-verified |
| Seed population | `sugar_beet.json` (55,000 seeds/ac, 0.65 stand); `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` (band 30,000-100,000; final stand 35,750; accepted) | source-verified |
| FS25 34 L/ha advisory only | `src/farmbench/tools/registry-work-order-planting.ts` (`seedRateAdvisory.advisoryOnly`) | source-verified |
| `root_crop` live | `src/farmbench/tools/registry/storage.ts#store_root_crop`; `isRootWeightLot` in sale paths | source-verified |
| Contract gate | `src/farmbench/engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `sugar_beet`; `#CONTRACT_SALE_STRICT_CROPS` does not | source-verified |
| Specialty membership | `src/farmbench/catalog/crops.ts#SPECIALTY_CROP_IDS` includes `sugar_beet` | source-verified |
| Final planting day 130 | `timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sugar_beet = 130`, `#finalPlantingDayForCrop` | source-verified |
| Root profile | `catalog/data/grain-handling.json` sugar beet (`root`, 75%, 240-720 h, frost-protection note) | source-verified |
| Discovery | `src/farmbench/tools/registry/observability.ts#getCropGuide`, `#getFieldStatus` | source-verified |

## End-to-end trace

- **Public tool/action:** `get_crop_guide`, `get_field_status` (observe, phase `*`).
- **Schema/registration/availability:** `observabilityToolEntries`.
- **Handler:** `getCropGuide` -> `findCropDefinition`; `getFieldStatus` -> field/stand reads.
- **Engine mutation / scheduler / Night:** none (read-only).
- **Observation/alert:** window, stages, sugar/tare projection, GDD, next enabling tool.
- **Ledger/NAV settlement:** none.

## Discrepancies

None at this stage. The FS25 rate is advisory and the catalog population is the authority.
