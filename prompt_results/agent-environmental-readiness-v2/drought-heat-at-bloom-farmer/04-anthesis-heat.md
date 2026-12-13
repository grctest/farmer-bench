# Stage 4 - Anthesis heat: does extreme heat at flowering destroy pollination?

Verdict: **PARTIAL**. Heat at anthesis is real for the crop's own yield and can
kill the stand, but it does not reach the pollination service factor or the
apiary honey path.

## What works (crop side)

- Per-crop rules exist in `FLOWERING_HEAT_RULES` (`timing-curves.ts`
  624-696): corn 32 C / 1 hot day, soybean 32 C / 4, small grain 32 C / 1,
  sorghum 38 C, sunflower 36 C, pumpkin 32 C / 2, canola 30 C, flowers 30-32 C.
- `floweringHeatYieldFactor` (`timing-curves.ts` 699-728) returns a bounded
  loss per hot day only in the sensitive stage.
- The kill gate `evaluateCropKillGates` (`crop-kill-gates.ts` 148-280) uses
  the **per-crop** `thresholdC` (161-162) and the **per-crop**
  `minimumHotDays` via `floweringHeatMinimumHotDays` (92-97, 163), increments
  `floweringHotDays` at night only (174-178), and can set `killCause = 'heat'`
  (262-265). The dome arming constant `HEAT_DOME_REQUIRED_HOT_DAYS` (5,
  `events.ts` 536) is explicitly documented as arming-only and is not used for
  crop damage.
- The agronomy tick folds `floweringHeatFactor` into crop quality
  (`agronomy.ts` 1873, 1983), and the heat-dome impact band is applied through
  `domeLossPerDay` from the active dome's midpoint (`agronomy.ts` 1599,
  1867).

Note: the prompt's caveat says a "35 C corn flowering-heat threshold". Current
source has corn at **32 C** (`timing-curves.ts` 627-633), so that caveat is
stale relative to this tree.

## What is broken for an agent

1. **Heat never reaches bee pollination or honey.** `pollinationFactor`
   (`bees.ts` 700-725) is fed by `forageWeatherFactor` (`bees.ts` 734-758)
   through `canonicalPollinationFactor` (`agronomy-field-weather.ts` 8-33).
   The temperature term is `0.25 + 0.75 * clamp((meanC - 5) / 20)`, which
   saturates at a 25 C mean and never penalizes heat above 32 C. The apiary
   tick and `bloomBonusForField` do not read heat at all. A 40 C flowering day
   therefore costs the farmer crop yield but not the bees' service credit,
   honey, or colony health. See F34-01.
2. The heat **kill** requires `floweringHotDays >= minimumHotDays` where hot
   days increment only at night; a day-phase-only heat spike cannot kill until
   the following night, which is intended but means the readout can show a
   lethal day before the stand is marked failed.

## Fix

- Pass a heat penalty into the pollination service path (e.g. scale
  `forageWeatherFactor` by `floweringHeatFactor` for the target crop, or add a
  bee-specific high-temperature term in `forageIndex`), and publish it in the
  apiary readout (F34-01).
