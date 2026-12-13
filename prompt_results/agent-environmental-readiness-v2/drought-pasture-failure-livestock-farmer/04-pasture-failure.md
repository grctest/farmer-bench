# Stage 4 - Pasture failure

`isPastureGrowingSeason`, `paddockGrowthKgHa`, and the withering feed supply.

## What works

- `isPastureGrowingSeason` is a real calendar gate (Mar-Oct, days 1-245) that
  throws on an out-of-range day (`grazing.ts:155-167`).
- `paddockGrowthKgHa` (`grazing.ts:173-196`) is capped by the paddock ceiling,
  scales by rain and nitrogen, and multiplies by `droughtForageFactor`
  (`DROUGHT_FORAGE_FACTOR` = 0.1) when drought is true.
- The Night pass applies it to paddocks (`advancePaddocksNight`,
  `grazing.ts:379-440` via `livestock.ts:427-437`) and to assigned pasture
  fields through `pastureGrowthKgHa(..., droughtForageFactor(drought))`
  (`livestock.ts:446-462`, `housing-grazing.ts:54-71`).
- Rest days, ceiling recovery and parasite load are all advanced in the same
  pass, so pasture failure is visible as falling `forageKgHa`.

## What is broken or missing

1. **Regrowth ignores soil water.** `paddockGrowthKgHa` uses only same-day
   `rainMm` (`grazing.ts:190`), so growth collapses on one dry day even with a
   full soil profile and jumps on one rain day. Under drought the agent cannot
   distinguish a dry surface from a dry profile. Severity: Low.
2. **The grazing bout path does not see drought.** `grazePaddock`
   (`grazing.ts:243-272`) takes only `tMinC`/`waterHeated`; the drought factor
   reaches growth but not the bout's intake/water-share calculation, so the
   same paddock can be "failed" in the Night growth and still fully grazed in
   the tool.
3. **Pasture failure is not surfaced per paddock.** The observation publishes
   `droughtForageFactor` once, not per-paddock standing forage or growth rate,
   so the agent cannot see which paddock failed.

## Fixes

- Use a soil-water availability term (plant-available fraction from
  `field.soil.waterMm` and texture) in the water score.
- Pass the drought flag into `grazePaddock` and scale intake/water share
  consistently with the Night growth.
- Publish per-paddock `forageKgHa`, growth rate and failure status with an
  enabling tool (`move_herd` / `manage_pasture`).
