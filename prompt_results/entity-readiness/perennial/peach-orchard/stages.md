# peach orchard block - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog exclusion and discovery
All gates pass. `PERENNIAL_PROFILES.peach`; block ids absent from the annual catalog.

## Stage 2 - Establishment and block creation
All gates pass. `src/farmbench/engine/perennial-blocks.ts#establishBlock` posts one
ledger entry and writes the block and structure atomically.

## Stage 3 - Training system and crop load
All gates pass. `#thinFruit` bounded to 90-150 once per year; training factors change
yield and cost.

## Stage 4 - Dormant pruning and annual work
All gates pass. `#pruneBlock` enforces the 350-60 window and once-per-season guard;
the unpruned x0.85 penalty is consumed at harvest.

## Stage 5 - Multi-year maturation and the bearing gate
Gates: E/R/X/F/O pass; S partial; P partial. Finding PP-01 (High): with a 3-year
bearing horizon, no peach sale can occur in a 365-day run.

## Stage 6 - Yield factor mechanics
All gates pass. `#perennialBlockFactor` with biennial strength 0.12.

## Stage 7 - Harvest and grade
Not reachable in 365 days (PP-01). Grade path exists for multi-year runs.

## Stage 8 - Sale and outlet gates
Not reachable in 365 days. `#sellPerennialFruitLot` + `lienSaleGuard`.

## Stage 9 - NAV, value and removal
Gates: E/R/X/F/O/S pass; P partial. Finding PP-02 (High): NAV and removal resale
bases disagree.

## Stage 10 - Alerts and observation
All gates pass. `#perennialBlockAlerts`, `#perennialBlockView`.

## Stage 11 - Failure modes and recovery
All gates pass. Specific, non-destructive rejections.

## Stage 12 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed orchard run executed.
