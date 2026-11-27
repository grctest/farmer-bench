# Stage 4 — Compost boundary

Flower cull must be usable as compost feedstock, and finished compost mass must be bounded by `COMPOST_FINISHED_SHARE` rather than created from nothing. The mass bound is real; the flower feedstock path is not.

## What works

- `buildCompostPile(state, facilityId, feedstockKg, clock)` (`manure-storage.ts:685-735`) validates `1 <= feedstockKg <= facility.levelKg` (`:699-703`), deducts that mass from the facility (`:727-733`), and computes `finishedKg = floor(feedstockKg × COMPOST_FINISHED_SHARE)` and `lostKg` as the complement (`:720-723`, constant `0.55` at `:90`). Mass is conserved.
- Cure requires `turnCount >= COMPOST_TURNS_REQUIRED (3)` and `age >= COMPOST_CURE_DAYS (60)` (`manure-storage.ts:88-89,515`); `turnCompost` books turn labour and the Night transition books `COMPOST_CURE_LABOUR_HOURS` (`lat.md/environmental-systems.md:25`).
- `applyFinishedCompost` carries the windrow's feedstock species and documented mass shrink through the shared setback/winter gates (`lat.md/environmental-systems.md:43`, `manure-storage.ts#applyFinishedCompost`).
- The `manage_manure` tool entry (`tools/registry/manure-storage.ts#manureStorageToolEntries`) exposes `buildCompostPile` at `:149`, so the action is dispatcher-reachable.

## What is broken or missing for an AI agent

- Feedstock is **only stored manure**: `buildCompostPile` reads `facility.levelKg` (`manure-storage.ts:699-703`) and stamps `feedstockSpeciesId: dominantManureSpecies(state)` (`:719`, helper at `:399`). There is no branch that consumes a flower-cull inventory lot, so cull stems cannot enter a windrow.
- No catalog record for a flower-cull compost feedstock exists; the keyword sweep finds no `flower`, `cull`, `bunch` or `florist` string in `src/farmbench/**`.
- Because the cull lot cannot be debited to a windrow, an agent's only outlet for it is a sale (which pays 95% of base per F-01/F-03) or inaction — the disposal boundary is inverted.
- `COMPOST_FINISHED_SHARE`, `COMPOST_TURNS_REQUIRED` and `COMPOST_CURE_DAYS` are code constants, not catalog-driven; a future flower-compost yield would be another literal.

## How to fix

1. Extend `buildCompostPile` (`manure-storage.ts:685-735`) with an optional `lotId`/`productId` source: resolve the lot, require grade `florist_cull`, consume its quantity via `consumeInventoryQuantity` (`storage-logistics.ts`), and carry its id into `CompostWindrowRecord.feedstockSpeciesId`.
2. Add a catalog flower-cull compost profile with finished-share, turns and cure days sourced through `catalog/provisional.ts#PROVISIONAL_REGISTER`.
3. Reject a compost build that names a *sound* flower lot, so sound bunches cannot be silently destroyed.

## Evidence

- `src/farmbench/engine/manure-storage.ts:88-90,399,515,685-735`; `tools/registry/manure-storage.ts:149`; `engine/storage-logistics.ts#consumeInventoryQuantity`; `lat.md/environmental-systems.md:19-25,39-43`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('manage_manure', { action: 'build_compost', facilityId: '<id>', feedstockKg: 100, lotId: '<cull-lot>' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: `lotId` is not read at `manure-storage.ts:685-690`, so the call draws from manure `levelKg` and leaves the cull lot untouched. [[lat.md/environmental-systems#Manure storage and valorization]]
