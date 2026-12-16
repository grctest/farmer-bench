# cherry orchard block - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog exclusion and discovery
All gates pass. `PERENNIAL_PROFILES.cherry`; block ids absent from the annual catalog.

## Stage 2 - Establishment and block creation
All gates pass. `src/farmbench/engine/perennial-blocks.ts#establishBlock`.

## Stage 3 - Training system and crop load
All gates pass. `#thinFruit` bounded to 105-165 once per year.

## Stage 4 - Dormant pruning and annual work
All gates pass. `#pruneBlock` enforces the 355-65 window and once-per-season guard.

## Stage 5 - Multi-year maturation and the bearing gate
Gates: E/R/X/F/O pass; S partial; P partial. Finding PC-01 (High): a 5-year bearing
horizon is the strictest in the catalog, so no cherry sale is possible in a
365-day run.

## Stage 6 - Yield factor mechanics
All gates pass. `#perennialBlockFactor` with biennial strength 0.1.

## Stage 7 - Harvest and grade
Not reachable in 365 days (PC-01).

## Stage 8 - Sale and outlet gates
Not reachable in 365 days. `#sellPerennialFruitLot` + `lienSaleGuard`.

## Stage 9 - NAV, value and removal
Gates: E/R/X/F/O/S pass; P partial. Finding PC-02 (High): NAV basis vs removal
resale basis mismatch (CH-06 remains the tracked caveat).

## Stage 10 - Alerts and observation
All gates pass. `#perennialBlockAlerts`, `#perennialBlockView`.

## Stage 11 - Failure modes and recovery
All gates pass. Specific, non-destructive rejections.

## Stage 12 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed orchard run executed.
