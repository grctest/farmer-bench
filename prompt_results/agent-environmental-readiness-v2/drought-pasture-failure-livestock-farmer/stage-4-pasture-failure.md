# Stage 4 — Pasture failure (drought–pasture failure)

## Intent

`lat.md/land-water.md` and `lat.md/community-welfare.md` intend a withering feed supply when drought is declared outside the growing season.

## Verified implementation

- `isPastureGrowingSeason(cropYearDay)` and `paddockGrowthKgHa` (`engine/grazing.ts:133,151`) gate growth; drought multiplies it by `droughtForageFactor` (`:172`), which is 0.1 under drought (`grazing.ts:111`). `source-verified`.
- The nightly tick consumes `isPastureGrowingSeason` (`livestock-tick.ts:988`) and `livestock.ts:421,470` feeds drought-scaled pasture into herd supply and a seasonal notice. `source-verified`.

## Verdict

**Works.** Pasture failure is a real state mutation in the feed-supply path, not a cosmetic notice.
