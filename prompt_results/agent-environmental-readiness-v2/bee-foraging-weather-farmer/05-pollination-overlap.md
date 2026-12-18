# Stage 5 - Pollination overlap

## What works (source-verified)

- `agronomy-field-weather.ts#canonicalPollinationFactor` is the shared live path:
  it sanitises non-finite weather, derives forage weather with
  `bees.ts#forageWeatherFactor` and crop benefit with `#pollinationFactor`.
  It is called by the flowering-stage agronomy tick (`agronomy.ts` 1403), by
  harvest completion (`crop-completion-harvest.ts#harvestPollinationValueFactor`
  230-245, and `crop-zone-commit.ts` 553-560) and by the field observation
  (`observe-views.ts` 3127-3141).
- `effectiveHives` and `requiredHivesPerAcre` bound service, and pollination
  contracts reserve colonies (`activePollinationContractColonyIds`,
  `isColonyReservedForPollination`).
- Contract settlement is real: `bees.ts#createApiarySystem` tracks bloom
  overlap, delivered colonies, forage, coordination, bloom-spray evidence,
  settlement risk and coverage, posts the fee under a once-key, and reconciles
  cancelled contracts after colony loss with a once-keyed deposit refund.
- The field decision projection publishes the last realized pollination factor
  and shortfall with enabling tools (`observe-alerts.ts` 4051-4065).

## Gaps for an agent

- **Medium - BEE-04:** the flowering gate uses field-resolved, regime-aware
  weather; both harvest gates use `dailyWeather(seed, day)` (no regime, no
  field microclimate). `lat.md/weather.md` claims they use the same field
  weather.
- **Medium - BEE-03:** the prompt-cited `pollinationForageWeather` (and its new
  `resolvePollinationForageWeather` / private `pollinationForageGrade`) has no
  production caller; the live path is `canonicalPollinationFactor`.
- **Medium - BEE-12:** derived buyer standing counts booking-only settlements as
  delivered contracts, and is overwritten farm-wide every phase.
- **Low - BEE-25:** contract efficacy is retrospective and field-level, not per
  colony-day; `deliveryBasis` is a summary string.
- **Low:** `accept_contract` takes `hiveCount` only - colony identity is the
  first N in apiary order, so the agent cannot choose which hives are rented.

## Verdict

**Functional on the live path**, but the two gates do not read the same
weather and the dead helper still looks authoritative.
