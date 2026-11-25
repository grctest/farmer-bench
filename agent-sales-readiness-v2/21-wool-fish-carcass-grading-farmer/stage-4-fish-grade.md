# Stage 4 — Fish grade

The agent needs `fishGrade` to be reachable through a public tool and to change price or buyer acceptance. **Works for cash:** `fishGrade` is genuinely live from pond health to a graded lot to a cash posting, and the care tool now carries `pondId` through the provider schema. The remaining gap is observability, not settlement.

## What works

- `fishGrade(healthPct)` (`src/farmbench/engine/animal-enterprises.ts:198-204`) maps health ≥85 → A, ≥70 → B, else C using `FISH_GRADE_HEALTH_THRESHOLDS` (`:48-51`).
- `harvestFishPond` calls it at `:557` and multiplies quantity × `FISH_CENTS_PER_LB` × `FISH_GRADE_MULTIPLIER[grade]` (A 1.1 / B 1 / C 0.85 at `:32-36`) into `lot.valueCents`/`grade` (`:577-587`). [[lat.md/livestock#Dairy and processing]]
- `sellFish` (`:682-738`) consumes fish lots, derives a per-pound value from `lot.valueCents / lot.quantity` (`:705-707`), and posts `cash`/`livestock_sales` with `finance.cashCents` resynced (`:717-736`). The `sell_fish` tool is registered at `src/farmbench/tools/registry/crop-animal-expansion.ts:498-530`; only `quantityLb` is accepted, so no caller price can be supplied.
- Care is reachable: `manage_fish_pond` reads `pondId` (`crop-animal-expansion.ts:564-584`) and `input-schema-fallbacks.json` now lists `pondId` for it; `careForFishPond` raises health by 10 (`animal-enterprises.ts:631-636`), and nightly care sustains +3 vs −2 (`:319-325`). Harvest books its own work order when absent (`crop-animal-expansion.ts:442-460`).

## What is broken or missing for an AI agent

- **F-03:** fish is not in the product catalog, so the general `sell_product` route returns `UNKNOWN_ID`; grade-to-cash uses a source constant rather than `settledLotPriceCents`.
- **F-04:** the grade is computed only at harvest (`fishGrade` caller is `harvestFishPond:557` alone); `fishPondStatus` (`:207-225`) and `get_fish_pond_status` do not report `projectedGrade` or the 85/70 thresholds. The agent must farm blindly toward an invisible target.
- The pond-health alert (`advanceAquacultureNight:353-357`) is not labelled with the grade consequence (`A`→`B` at 85, `B`→`C` at 70), so the urgency of care is understated.

## How to fix

1. Add `projectedGrade` and `gradeThresholds` to `fishPondStatus`/`get_fish_pond_status` and a `POND_GRADE_DOWNGRADE` alert keyed to the next threshold crossing.
2. Add a provisional catalog `fish` product and route the sale through `settledLotPriceCents` while reporting the quote used. [[lat.md/catalog-domains]]
3. Add a seeded test: care a pond to ≥85 health, harvest, and assert `sell_fish` cash exceeds the same pond harvested at <70.

## Evidence

`src/farmbench/engine/animal-enterprises.ts:31-51,198-225,319-325,557-587,631-636,682-738`; `src/farmbench/tools/registry/crop-animal-expansion.ts:498-584`; `src/farmbench/tools/input-schema-fallbacks.json` (`manage_fish_pond: ['action','pondId']`); `src/farmbench/tools/input-schema-fallbacks.ts:470-477`. [[lat.md/tool-domains#Schema fallbacks]] Probe unavailable (shared-mount EIO).
