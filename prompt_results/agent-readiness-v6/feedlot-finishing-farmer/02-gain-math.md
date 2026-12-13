# Stage 2 - Gain math

Feed conversion and the daily gain ceiling must turn fed kilograms into real liveweight, so a poor ration lowers sale weight rather than only publishing a notice.

## Trace

- **Exposed.** Feeding is `manage_livestock action=feed` (`src/farmbench/tools/livestock/registry-livestock.ts`); growth readouts are `get_cohort_status` (`registry-livestock-husbandry.ts`) and `manage_livestock action=weigh`.
- **Reachable.** The feed action requires an inventory lot, a herd, positive kilograms and (for strict or mixed rations) a complete published card; the Night tick consumes the herd feed reserve.
- **Executed.** On Night, `advanceHerdForTick` computes `growthRatio = calibratedFeedConversionRatio('feedlot') ?? GROWTH_RATIO`, then `finalizeHerdTick` converts consumed reserve/pasture feed with `feedConversionGainKg` and caps the result at `cohortGrowthPotentialKg`, itself `min(COHORT_DAILY_GAIN_KG, remaining-to-market, dailyGainCeilingKg)`. `avgWeightKg` is capped at `CALIBRATED_CAP_WEIGHT_KG['feedlot'] = 650`.
- **Effective.** At placement (380 kg) `dailyGainCeilingKg` is ~1.46 kg/day and the calibrated FCR is 6.0; 10 kg/head/day of ration therefore clears the gain ceiling. Feeding less or a lower-quality reserve lowers the gain, and a herd at 650 kg gains nothing further. Individual detail uses `advanceAnimalsGrowth`, which caps gain by the curve headroom for the animal's age.
- **Observable.** `manage_livestock action=cohort|batch_status` reports `dailyGainKg`, `daysToMarket`, `feedConversionRatio` from the calibrated authority, and `readyForMarket`; `action=growth_curve|age_class` reports `speciesStageReport`, whose FCR comes from the weight-varying `feedConversionAtWeight` instead. Notices report incomplete rations and phase misses.
- **Settled.** Weight is persisted on the herd; book value is not revalued for gain (documented book-value NAV in `lat.md/scoring.md`), so the gain is realized in cash at sale rather than in `valueCents`.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Observation | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock` feed | `feedLivestock` | reserve debit, `feedLot` stamp | - | `feedReserveKg`, `feedLot` | `outputMultiplier`, `feedHazardCode` | [[src/farmbench/tools/livestock/registry-livestock.ts]] | source-verified |
| Executed | Night tick | - | gain calculation | `advanceHerdForTick` | `avgWeightKg` | - | [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]] | source-verified |
| Gain ceiling | readout | - | - | - | - | `dailyGainKg` | [[src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg]] | source-verified |
| FCR | readout/tick | - | - | - | - | `feedConversionRatio` | [[src/farmbench/engine/calibrated-livestock.ts#calibratedFeedConversionRatio]] | source-verified |
| Weighted FCR | readout only | - | - | - | - | `speciesStageReport` | [[src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight]] | source-verified |

## Result

**Functional with one Low drift.** Liveweight gain is real and feed-driven. `feedConversionAtWeight` is not the tick authority: at 380 kg it returns 6.2 and at 650 kg 7.2, while the Night tick uses the calibrated constant 6.0, so `speciesStageReport` forecasts disagree with actual growth (FL-03). No weight trajectory was runtime-probed.
