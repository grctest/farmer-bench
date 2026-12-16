# grape vineyard block - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog exclusion and discovery
All gates pass. `PERENNIAL_PROFILES.grape` (700 chill hours, bearing 3); block ids
are absent from the annual catalog.

## Stage 2 - Establishment and block creation
All gates pass. `src/farmbench/engine/perennial-blocks.ts#establishBlock` posts one
equipment/cash entry and writes the structure and block record atomically.

## Stage 3 - Training system and crop load
All gates pass. `#TRAINING_SYSTEMS`, `#TRAINING_SYSTEM_FACTORS`; `#thinFruit`
bounded to the 110-170 band once per year.

## Stage 4 - Dormant pruning and annual work
All gates pass. `#pruneBlock` enforces the 345-60 window and the once-per-season guard;
unpruned blocks take x0.85 in `#perennialBlockFactor`.

## Stage 5 - Multi-year maturation and the bearing gate
Gates: E/R/X/F/O pass; S partial; P partial. Finding PG-01 (High): with
`bearingAgeYears: 3`, no grape sale can occur inside a single 365-day run.

## Stage 6 - Yield factor mechanics
All gates pass. `#perennialBlockFactor` uses the same base, unpruned, overload,
biennial (0.07), noise and clamp terms as the shared formula.

## Stage 7 - Harvest and grade
Not reachable in 365 days (PG-01). `#harvestBlock` grades and mints
`FRUIT-<fieldId>-<year>` with bounded history when reachable.

## Stage 8 - Sale and outlet gates
Not reachable in 365 days. `#sellPerennialFruitLot` + `lienSaleGuard`.

## Stage 9 - NAV, value and removal
Gates: E/R/X/F/O/S pass; P partial. Finding PG-02 (High): the NAV basis and the
`removeBlock` resale credit disagree (same source shape as the apple audit).

## Stage 10 - Alerts and observation
All gates pass. `#perennialBlockAlerts`, `#perennialBlockView`.

## Stage 11 - Failure modes and recovery
All gates pass. Bounded, specific rejections; no lot or cash on failure.

## Stage 12 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed vineyard run executed.
