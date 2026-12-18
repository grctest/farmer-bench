# Stage 4 - Pasture failure

Drought should wither standing forage and collapse regrowth, so the grazing herd
runs on stored feed.

## What works (source-verified)

- `src/farmbench/engine/grazing.ts` lines 143-148 define
  `DROUGHT_FORAGE_FACTOR = 0.1` and `droughtForageFactor(drought)`; line 207
  applies it in `paddockGrowthKgHa` (lines 186-209), which is also season-gated
  by `isPastureGrowingSeason` (lines 168-180, growth days 1-245).
- `src/farmbench/engine/livestock.ts#createLivestockSystem` line 403 resolves
  drought, calls `advancePaddocksNight` with it on the Night pass (lines
  450-460), and grows field pasture with `pastureGrowthKgHa(..., 
  droughtForageFactor(drought))` (lines 462-486).
- `src/farmbench/engine/forage.ts` withers standing grazed forage 2% per day
  under drought (`DROUGHT_WITHER_SHARE_PER_DAY` line 155,
  `witherGrazedForage` lines 158-167, applied lines 939-948).
- Grazing intake draws standing biomass (`livestock-tick-helpers.ts#pastureIntake`
  lines 129-168), and stocking density is measured over the same grazeable
  acres (`housing-grazing.ts#grazeablePastureAcres` lines 120-139).

## Gaps for an agent

- **Rotation rest bypasses drought** (Medium, new M4). `restHousingPaddock`
  (`src/farmbench/tools/registry/housing.ts` lines 207-241) calls
  `restPaddockGrowth` with only days and day-of-year; the helper defaults to
  12 mm rain and 40 kg/ha N and no drought, producing ~21.6 kg/ha/day for seven
  days (~151 kg/ha) during a declared drought, versus ~2.2 kg/ha/day on the
  nightly drought path. `rotate_pasture` reaches it at `housing.ts` lines
  752-757.
- **Field growth is not season-gated** (Low, new L4).
  `livestock.ts` lines 462-486 grow `field.forageKgHa` in every season using
  day buckets (`<150` early, `<260` peak, else late); day 246-260 (November)
  still gets the full peak factor, while paddock growth has stopped and
  `winterRationForHousing` (`grazing.ts` line 605) treats the same days as
  winter.
- **A winter drought is invisible at paddock level** (Low, historical stage
  note, still true): `paddockGrowthKgHa` returns 0 outside days 1-245, so a
  drought event in the off-season only changes the field path and the event
  list.
- **Double dryness** (Low, historical stage note, still true): the drought
  regime already multiplies precipitation by 0.7
  (`regimes.json`), then the code multiplies regrowth by 0.1 and withers 2%/day.

## Fix

Pass the resolved drought flag and actual precipitation into
`restHousingPaddock`/`restPaddockGrowth`, gate the field growth with
`isPastureGrowingSeason`, and consider using the regime's precipitation deficit
instead of stacking a flat 0.1 on top of it.

## Verdict

**Functional but leaky.** Drought collapses pasture in the nightly path, while a
rotation move can regrow it at the non-drought rate.
