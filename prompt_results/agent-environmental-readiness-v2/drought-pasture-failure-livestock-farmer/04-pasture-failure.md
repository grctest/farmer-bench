# Stage 4 — Pasture failure

## Scope

Do `isPastureGrowingSeason` and `paddockGrowthKgHa` actually wither the feed supply under drought, and does that feed into herd intake?

## What the design says

- `lat.md/livestock-systems.md` (Housing and grazing): pasture grows Mar–Oct on the crop-year calendar; drought shrinks regrowth.
- `lat.md/nutrient-herd-detail.md` (Reserves and mortality): pasture covers the daily feed need before reserves.

## What the code does

- `src/farmbench/engine/grazing.ts#isPastureGrowingSeason` — true for crop-year days 1..245 (`PASTURE_GROWTH_START_DAY`/`PASTURE_GROWTH_END_DAY`), throws outside 1..365.
- `src/farmbench/engine/grazing.ts#paddockGrowthKgHa` — returns 0 outside the growing season; otherwise `min(ceiling/30, 45 * min(water, nitrogen)) * droughtForageFactor(drought)` where `water = min(1, rain/25)` and `nitrogen = min(1, 0.4 + N/100)`.
- `src/farmbench/engine/grazing.ts#DROUGHT_FORAGE_FACTOR = 0.1`; `droughtForageFactor(true) = 0.1`.
- `src/farmbench/engine/grazing.ts#advancePaddocksNight` — applies `paddockGrowthKgHa` per paddock and passes `drought` through; occupied paddocks stop resting.
- Field pasture path: `src/farmbench/engine/livestock.ts#createLivestockSystem` grows `field.forageKgHa` on night ticks for fields with `pastureAcres > 0` using `pastureGrowthKgHa(runWx.precipMm, field.soil.nitrogenKgHa, stage, droughtForageFactor(drought))`, capped at 4000 kg/ha.
- Consumption: `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` draws up to 60% of the daily feed need from `field.forageKgHa` for beef/feedlot/sheep/dairy, reducing the reserve draw.

## Probe evidence (fixed seed)

- `isPastureGrowingSeason(120)` = true; `isPastureGrowingSeason(300)` = false.
- `paddockGrowthKgHa({cropYearDay:120, rainMm:30, nitrogenKgHa:40, ceilingKgHa:3000})` = 36 kg/ha; with `drought:true` = 3.6 kg/ha (ratio 0.1).
- `advancePaddocksNight` receives the drought flag and produces the same 0.1x regrowth.

## What works

- Growing season gate is exact (Mar–Oct; 1..245).
- Drought withers pasture to 10% of normal regrowth in both the paddock and field paths.
- Withering field forage reduces `pastureIntake`, pushing the herd onto its feed reserve, closing the loop.

## What is broken or missing

1. **Field pasture grows in winter** (F5): the `livestock.ts` field path uses a coarse `stage` (`early` < 150, `peak` < 260, `late` else) and never calls `isPastureGrowingSeason`, so field `forageKgHa` keeps growing at 0.4x on days 260–365 (Nov–Feb) while paddock growth correctly stops at day 245. This makes field forage a second, inconsistent pasture authority.
2. **No pasture-state drought readout for the agent in `get_herd_status`**: `droughtForageFactor` in `get_herd_status` is regime-only (F2), so the agent cannot trust the herd card to know pasture is withering.
3. **`severe_drought` does not wither pasture** (F1).

## Fixes

- `src/farmbench/engine/livestock.ts#createLivestockSystem`: gate the field pasture growth block with `isPastureGrowingSeason(context.completedClock.day)` (return 0 growth outside the season), or have it call `paddockGrowthKgHa` so there is one growth authority.
- Fix `droughtForageFactor` in `foundation.ts#get_herd_status` (F2).
- Include `severe_drought` in the drought flag (F1).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: pasture failure works; field-growth calendar is inconsistent.
