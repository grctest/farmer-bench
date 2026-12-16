# strawberry planting block - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog exclusion and discovery
All gates pass. `PERENNIAL_PROFILES.strawberry`; block ids absent from the annual
catalog.

## Stage 2 - Establishment and block creation
All gates pass. `src/farmbench/engine/perennial-blocks.ts#establishBlock` posts one
ledger entry and writes the block and structure atomically.

## Stage 3 - Training system and crop load
All gates pass. `#thinFruit` bounded to 90-150 once per year; training factors
change yield and cost.

## Stage 4 - Dormant pruning and annual work
All gates pass. `#pruneBlock` enforces the 340-60 window and once-per-season guard.

## Stage 5 - Multi-year maturation and the bearing gate
All gates pass. `#harvestBlock` cannot harvest on the establishment day but permits
an in-year harvest at `bearingAgeYears: 1`.

## Stage 6 - Yield factor mechanics
All gates pass. `#perennialBlockFactor` with biennial strength 0.05; provisional
yield/price tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`.

## Stage 7 - Harvest and grade
All gates pass. `#harvestBlock` grades US No.1 >=0.85 / No.2 >=0.7 / sample and
mints a bounded `FRUIT-<fieldId>-<year>` lot.

## Stage 8 - Sale and outlet gates
All gates pass. `#sellPerennialFruitLot` prices from book value per unit and
honours `src/farmbench/engine/lender.ts#lienSaleGuard`.

## Stage 9 - NAV, value and removal
Gates: E/R/X/F/O/S pass; P partial. Finding PS-01 (High): NAV full-basis structure
value vs condition-scaled removal resale.

## Stage 10 - Alerts and observation
All gates pass. `#perennialBlockAlerts`, `#perennialBlockView`.

## Stage 11 - Failure modes and recovery
All gates pass. Specific, non-destructive rejections; no failed action mints a lot.

## Stage 12 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. Finding PS-02 (Medium): yield and price are
provisional; no calibration evidence exists. No fixed-seed run executed.
