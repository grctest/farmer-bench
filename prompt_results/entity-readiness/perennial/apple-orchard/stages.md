# apple orchard block - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity, catalog exclusion and discovery
All gates pass. `PERENNIAL_PROFILES.apple` (900 chill hours, bearing 4); block ids are
not annual catalog ids, so no `plant_crop` path accepts one.

## Stage 2 - Establishment and block creation
All gates pass. `src/farmbench/engine/perennial-blocks.ts#establishBlock` requires
an empty field and cash >= acres x cost, writes `establishedYearIndex`, load and an
empty yield history, and creates structure `PERENNIAL-<fieldId>` with
`perennialBlockValueCents`; one equipment/cash ledger posting.

## Stage 3 - Training system and crop load
All gates pass. `#TRAINING_SYSTEMS` and `#TRAINING_SYSTEM_FACTORS` change yield and
cost; `#thinFruit` accepts a bounded load in the profile band (100-160 for apple)
once per year.

## Stage 4 - Dormant pruning and annual work
All gates pass. `#pruneBlock` enforces the dormant window (350-70 wrap) and the
`lastPruneSeasonStartYear` guard, charges acres x prune cost, and an unpruned block
takes the x0.85 penalty in `#perennialBlockFactor` at harvest.

## Stage 5 - Multi-year maturation and the bearing gate
Gates: E/R/X/F/O pass; S partial; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| NOT_BEARING under bearing age | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` | source-verified |
| Bearing check also in agronomy | `src/farmbench/engine/perennial-blocks.ts` (`yearsToBearing`, `bearsWithinHorizon`) | source-verified |

Finding PA-01 (High): with `bearingAgeYears: 4` and a 365-day horizon, no apple
fruit can be harvested or sold in a scored run. The view is honest (`bearsWithinHorizon`),
but the entity is economically unavailable. Fix: allow multi-year attempts or an
explicit capital-asset scoring lane. Positive: a 4-year run sells fruit.
Negative: a year-1 harvest still refuses.

## Stage 6 - Yield factor mechanics
All gates pass. `#perennialBlockFactor`: base `0.25 + age/(bearingAge*1.5)`,
unpruned x0.85, overload reduction capped 0.25, biennial x(1 - 0.18) only when last
exceeds the non-advisory mean, noise x(0.97 + 0.03n), clamped [0.6, 1.2], rounded.

## Stage 7 - Harvest and grade
Not reachable in 365 days (PA-01). The code path `#harvestBlock` grades
US No.1 >=0.85 / No.2 >=0.7 / sample at 1/0.85/0.65 and mints
`FRUIT-<fieldId>-<year>` with bounded history (4).

## Stage 8 - Sale and outlet gates
Not reachable in 365 days. `#sellPerennialFruitLot` prices at book value per unit
and honours `src/farmbench/engine/lender.ts#lienSaleGuard`.

## Stage 9 - NAV, value and removal
Gates: E/R/X/F/O/S pass; P partial.

| Claim | Source symbol | Class |
|---|---|---|
| Value formula `max(1, round(acres x cost x factor))` | `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` | source-verified |
| NAV counts structures at full basis | `src/farmbench/engine/scoring.ts#computeNav` | source-verified |
| Removal credits salvage | `src/farmbench/engine/perennial-blocks.ts#removeBlock` | source-verified |

Finding PA-02 (High): NAV prices the block at full-basis structure value while
removal credits a condition/salvage-adjusted resale, so the two bases disagree by
design. Fix: align `removeBlock`'s credit with the NAV basis or disclose both.

## Stage 10 - Alerts and observation
All gates pass. `#perennialBlockAlerts` emits prune/thin alerts with enabling tools;
`#perennialBlockView` publishes age, load, next tool and bearing gate.

## Stage 11 - Failure modes and recovery
All gates pass. Non-empty field, insufficient cash, out-of-window work, repeat work, NOT_BEARING and a stale structure after removal each return a specific code.

## Stage 12 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed orchard run executed.
