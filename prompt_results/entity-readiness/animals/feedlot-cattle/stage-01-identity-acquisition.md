# Stage 1 - Identity, catalog and acquisition

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Catalog | `animals.json`: `feedlot`, "Feedlot", `units: "0-60"`, products `graded-carcass` + `manure`, 10 kg feed, 40 L water, 20 kg manure, 120000c/head | source-verified |
| Cap | `HERD_CAPACITY_CAPS.feedlot = 60` and `HERD_HOUSING_CAPS.feedlot = 60` (`registry-livestock-sales.ts`, `livestock-constants.ts`) | source-verified |
| Alias (calibrated) | `ENGINE_SPECIES_TO_CALIBRATED.feedlot = 'beef_feedlot'` and `SPECIES_LIFECYCLE_BASELINES.beef_feedlot` (`src/farmbench/engine/calibrated-livestock.ts`) | source-verified |
| Alias (acquisition) | `SPECIES_ID_ALIASES` has `feeder`, `feeder_cattle`, `feedlot_cattle`, but **not** `beef_feedlot`; `canonicalSpeciesId` -> `normalizeLivestockSpeciesId` (`registry-livestock-sales.ts`) | source-verified |
| Cash gate | `buyLivestock` debits cash + starter reserve before mutation | source-verified |

## Findings

### FF-F04 - `beef_feedlot` alias is not accepted at the acquisition boundary (Medium)

`buy_livestock species=beef_feedlot` normalises through `SPECIES_ID_ALIASES`, which lacks `beef_feedlot`, then fails the animal-catalog lookup with `UNKNOWN_SPECIES`. The alias only exists in the calibrated baseline map, so an agent following the documented name is rejected while `feedlot` works. It does not hide a distinct species (there is one feedlot definition), but the advertised alias is dead at the public boundary.

- Fix: add `beef_feedlot: 'feedlot'` to `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (or normalise via `normalizeCalibratedSpeciesId` in `canonicalSpeciesId`).
- Positive regression: `canonicalSpeciesId('beef_feedlot') === 'feedlot'` and a purchase succeeds.
- Negative regression: an unknown `beefalo` still returns `UNKNOWN_SPECIES`.

### FF-F05 (Low, corrected) - Stale `createLivestockSystem` citation

The prompt cites `src/farmbench/engine/livestock.ts#createLivestockSystem`; the symbol exists as the herd tick system (`livestock.ts:368`, constructed in `systems.ts:194`), so the citation is stale only because herd creation/acquisition is `buyLivestock` (`registry-livestock-sales.ts:1677`).
