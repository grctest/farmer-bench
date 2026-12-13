# Stage 5 - Feed reserves

Cover days and drought-driven mortality settlement.

## What works

- `reserveCoverageDays` and `reserveCoverageDaysForHerd`
  (`livestock-reserves.ts:270-294`) project days of cover and return the
  unbounded sentinel at zero need.
- Feed reserve is really consumed by the tick (`livestock.ts#updateLivestock`,
  `updateLivestock` feed branch) and topped up by the winter ration path
  (`livestock-tick.ts:1605-1607`), so a failed pasture draws the reserve down.
- `dailyMortality` (`livestock-reserves.ts:196+`) adds shortage/condition/
  thermal terms, and `settleMortality` (`livestock-tick-helpers.ts`) settles
  integer head loss plus mortality debt in the live tick.
- A damaged bin/silo raises nightly shrink through
  `failedStorageSpoilageFactor` (`lat.md/land-water.md#Farm utilities`), so
  stored feed quality is not free.

## What is broken or missing

1. **Drought is invisible in the cover readout.** The 1.5x water need is not
   threaded into `reserveQualityReport` or the observation
   (`observe-alerts.ts:2642-2646`), so water days of cover are over-reported
   exactly when drought doubles the pressure. Severity: Medium.
2. **No feed-cover alert tied to pasture failure.** Pasture growth falls to
   10% but there is no alert that projects feed days against the drought
   factor and names a buy/hay/ration tool; the agent must infer it from raw
   reserve numbers.
3. **Mortality attribution is aggregate.** Drought losses settle through the
   general mortality terms; there is no `drought` cause on the mortality
   record, so the agent cannot tell a drought death from disease or cold.

## Fixes

- Thread drought into the reserve report and publish water/feed days on the
  drought-scaled need.
- Add a pasture-failure feed-cover alert with an enabling tool
  (`manage_livestock` feed action or forage market).
- Tag drought-attributable mortality in the settlement result and the
  observation.
