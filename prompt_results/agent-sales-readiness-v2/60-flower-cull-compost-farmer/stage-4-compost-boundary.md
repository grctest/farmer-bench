# Stage 4 - Compost boundary

- **Lens:** can flower cull actually feed `buildCompostPile`, and is finished compost mass bounded by `COMPOST_FINISHED_SHARE` rather than created from nothing?
- **Fixed seed:** `--seed 1`
- **Probe command:** `cd /workspace/farmer-bench && bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts` (scenario `compost_from_manure_not_flowers`) and `.../probes/flower-probe2.ts` (scenario `compost_windrow_from_manure`)
- **Observed ledger delta (seed 1):** facility registration `cash -800`; one simulated day `cash -140,593` (ordinary Night settlement, identical with and without the cull lot); `manage_manure action=pile` with `feedstockKg: 10` plus a cull `lotId` -> `VALIDATION_ERROR` (additional properties), cash `0`, cull lot `100 -> 100`. A clean 1 kg pile -> `OK`, windrow `COMPOST-0-2-0`, cull lot still untouched.
- **Verdict:** `dead/missing` for flower cull feedstock. The compost mass bound itself works.

## Intent in the docs

`lat.md/environmental-systems.md#Manure storage and valorization` describes an "optional manure-storage seam" that tracks composting "without a second nutrient ledger": fill volume comes from the herd-pool delta, and "A compost windrow is finished only after `COMPOST_TURNS_REQUIRED` turns and `COMPOST_CURE_DAYS` days." `lat.md/crops.md#Soil amendments and biologicals` says `AMENDMENT_PROFILES` publishes a compost profile and `applySoilAmendment` charges the fertilizer account. The docs describe grain/livestock analogues as the nearest owners - they do not document a flower-cull feedstock.

## What the code does

- `src/farmbench/engine/manure-storage.ts#buildCompostPile(state, facilityId, feedstockKg, clock)` - the signature has no inventory lot, species or product argument.
  - `feedstockSpeciesId = dominantManureSpecies(state)` (line 897, defined line 514) - always a herd species.
  - Feedstock is drawn by `removeManureFromPool(state, min(feedstockKg, herdManureKg(state)))` and `drawManureFromStorage(..., 'windrowFeed', facilityId)` (lines 898-907).
  - `finishedKg: Math.floor(feedstockKg * COMPOST_FINISHED_SHARE)` and `lostKg` is the remainder (lines 921-922); `#COMPOST_FINISHED_SHARE` is `0.55`, `#COMPOST_TURNS_REQUIRED` `3`, `#COMPOST_CURE_DAYS` `60`.
- `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` `manage_manure action=pile` accepts only `facilityId` and `feedstockKg` (lines 302-327); the input schema is `additionalProperties: false`.
- `src/farmbench/engine/manure-storage.ts#applyFinishedCompost` uses `windrow.finishedKg` as the nutrient basis (line 1100 `Math.max(1, windrow.finishedKg)`), removes the windrow, and routes through `applySoilAmendment` plus the manure setback/winter gates.

## Probe evidence

| Scenario | Call | Result |
|---|---|---|
| `compost_from_manure_not_flowers` | `manage_manure{action:'pile', facilityId, feedstockKg:10, lotId:'PROBE-CU', feedstockSpeciesId:'cut_flowers'}` | `VALIDATION_ERROR` - two additional properties; cash 0; cull lot `100 -> 100` |
| `compost_windrow_from_manure` | `manage_manure{action:'pile', facilityId, feedstockKg:1}` after one Night | `OK`, windrow `COMPOST-0-2-0`, `feedstockKg: 1`, `cured: false` |
| Night duty diff | one day with vs without a cull lot | cash delta identical (`-140,593`); no compost or waste posting for the cull lot |

## What works

- Finished compost mass is bounded: `finishedKg = floor(feedstockKg x 0.55)` is fixed at pile build and the remainder is recorded as `lostKg`; `applyFinishedCompost` consumes that finished mass as the nutrient basis and removes the windrow.
- Turns and cure days gate application (`cured` only after 3 turns and 60 days), so a windrow cannot be applied instantly.
- Compost application honours the manure setback and winter gates and posts through the shared soil-amendment authority.

## What is broken or missing

1. **No flower-cull feedstock path.** There is no way, through any tool, to name a flower cull lot when building a windrow; the cull lot is never debited and never contributes mass. The nearest verified owner is `buildCompostPile`'s herd-manure draw (`removeManureFromPool`/`drawManureFromStorage`). This is the central missing mechanic of the lens.
2. **The windrow readout hides the mass bound.** `manage_manure action=status` publishes `feedstockKg`, `turnCount`, `temperatureC`, `cured` but not `feedstockSpeciesId`, `finishedKg` or `lostKg`, so an agent cannot see that 45% of the feedstock is a documented loss.
3. **No nutrient profile for an ornamental feedstock.** `applyFinishedCompost` calls `manureProfileIdForSpecies(windrow.feedstockSpeciesId)` and returns `UNSUPPORTED` when null (lines 1000-1005). A flower feedstock would need a profile mapping, or the cull route would die at application even if the pile were wired.

## Fixes

- Extend `src/farmbench/engine/manure-storage.ts#buildCompostPile` with an optional `feedstockLotId`. Resolve the lot through `isFlowerLot` + `FLOWER_SALE_UNIT`, convert bunches with `flower-contract.ts#flowerBunchesToPounds`, debit it with `storage-logistics.ts#consumeInventoryQuantity`, and add the mass to `feedstockKg`. Keep `COMPOST_FINISHED_SHARE` as the mass bound.
- Map an ornamental feedstock species (e.g. `flower_cull`) to a nutrient profile in `manure-application.ts#manureProfileIdForSpecies`, or explicitly return a published zero-N/P/K profile instead of `UNSUPPORTED`.
- Expose `feedstockSpeciesId`, `finishedKg` and `lostKg` in `manage_manure action=status`.

## Symbols inspected

`src/farmbench/engine/manure-storage.ts#buildCompostPile` · `#COMPOST_FINISHED_SHARE` · `#COMPOST_TURNS_REQUIRED` · `#COMPOST_CURE_DAYS` · `#dominantManureSpecies` · `#turnCompost` · `#applyFinishedCompost` · `#removeManureFromPool` · `#drawManureFromStorage` · `src/farmbench/tools/registry/manure-storage.ts#manureStorageToolEntries` · `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` · `#applySoilAmendment` · `src/farmbench/engine/manure-application.ts#manureProfileIdForSpecies`
