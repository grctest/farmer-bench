# Stage 3 - Ration and nutrition (good and bad)

**Status: Partially functional (source-verified).** The four-part sheep ration
(hay + sheep-mineral), the forbidden cattle mineral-mix, the dose-dependent copper
assessment, and the 28-day withdrawal are implemented. Two settlement defects
remain around copper: the nightly re-dose and the product-sale withdrawal probe.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Sheep card is hay + sheep-mineral; silage substitute; `mineral-mix` forbidden | `manage_livestock action:feed` | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.sheep` | `herd.feedLot.components` | feed result `rationCode` | `evaluateRation` output multiplier | source-verified |
| Cattle mineral refused unless explicitly accepted | `feed` | `registry-livestock.ts#feedLivestock`: `PRECONDITION_FAILED FEED_HAZARD_REFUSED` when `hazard.code==='COPPER_TOXICITY'` and `allowHazard!==true` | none (refused) | rejection names `manage_feed_safety` | none | source-verified |
| Cattle mineral carries copper 160 mg/kg; toxic at 50 mg/head | `feed` / `minerals` | `livestock-ration.ts#FEED_COMPOSITION_CATALOG['mineral-mix']`; `livestock-nutrition.ts#COPPER_TOXIC_MG_PER_HEAD=50`, `#assessCopperPoisoning` | dose stamp | copper risk band alert | vet 5000 + 750/head, deaths up to 20% | source-verified |
| 28-day withdrawal blocks sale | live head, product | `#COPPER_TOXICITY_WITHDRAWAL_DAYS=28` (112 ticks) in `applyCopperPoisoning` | `herd.treatments[]` (herd path) or per-animal `withdrawalUntilYearIndex/Day` (individual path) | `get_herd_status` withdrawal | sale gate | source-verified |
| Pre-feed warning before wrong mineral | observation | `observe-alerts.ts#copperRiskAlerts` (`mineral:copper-inventory:<herd>` high, names `sheep-mineral`) | none | `buildObservation` alerts | none | source-verified |
| Abrupt switch penalty | `feed` | `livestock-ration.ts#rationSwitchPenalty`, consumed in `livestock-husbandry.ts#herdDiscipline` | `feedLot.lastRationChange*` | "acidosis watch" notice | health penalty 0.6/day (7 days) | source-verified |
| Heat cuts intake | tick | `#heatIntakeFactor`, `#heatFactorForHerd`, consumed in `livestock-tick.ts#advanceHerdForTick` and `herdDiscipline` | derived | heat notice | production/condition | source-verified |

## Trace

`feed` resolves the lot and the full component list, then `evaluateRation` scores
completeness. A forbidden component (cattle mineral for sheep) is never "complete"
even when hay is present. Unless the agent opts in with `allowHazard`, the feed is
refused. With the opt-in, `assessCopperPoisoning` computes dose per head from
`quantityKg * 160 / head`, applies health loss, deaths, per-head infected/exposed
stamps and a 112-tick withdrawal, and posts the vet fee.

At each Night tick, `advanceHerdForTick` also calls
`livestock-nutrition.ts#applyNightlyCopperDose` when the active feed lot is a
copper-bearing mineral and the mineral reserve is positive. That helper re-derives
the dose from `herd.minerals.inventoryKg` against the *feed lot's* product, stamps
a `(lot, year, day)` key, and applies `applyCopperPoisoning` again.

## Findings

- **SHP-01 (High):** the nightly copper dose can poison repeatedly and without a vet posting.
  `applyNightlyCopperDose` (`src/farmbench/engine/livestock-nutrition.ts:913-965`)
  attributes the whole mineral reserve to the active feed lot product. If the flock
  was fed a cattle-mineral lot and later supplemented with `sheep-mineral`, the
  reserve is sheep-safe yet the nightly path still poisons against `mineral-mix`.
  The dose does not consume the reserve and posts no ledger entry (its comment
  assumes the minerals handler already billed), so each night can kill another
  `head * severity * 0.2` and re-extend the 28-day withdrawal until the reserve is
  drawn down at 0.02 kg/head/day. Fix: persist the supplemented product on
  `HerdMineralState`, consume the reserve when a dose applies, and post the vet fee
  through a once-keyed ledger entry per dose key. Positive scenario: sheep fed
  cattle mineral once, then supplemented sheep-mineral, next Night shows no new
  deaths and no withdrawal extension. Negative: reserve from a cattle-mineral lot
  still dosed exactly once per lot/day with one vet posting.
- **SHP-02 (High):** copper withdrawal on per-head stamps does not block product sales.
  `applyCopperPoisoning` stamps `withdrawalUntilYearIndex/Day` on individuals and adds
  no group treatment record when individuals exist (the normal individual-detail
  path). `food-safety.ts#herdWithdrawalActive` reads only `herd.treatments`, so
  `matchingWithdrawalActive`/`lotWithdrawalProbe` report no active withdrawal for a
  wool lot from that herd. Fix: make `herdWithdrawalActive` also consider active
  per-animal `withdrawalUntil*` stamps (or write a herd-level aggregate treatment
  record with the same clock). Positive: wool from a copper-withdrawn flock is refused
  with `WITHDRAWAL_ACTIVE` until day 28. Negative: wool from a clean flock still sells.
- **SHP-03 (Medium):** one-day over-block in the per-animal tick conversion.
  `livestock-cohorts.ts#checkAnimalSaleAllowed` computes
  `yearIndex*1460 + withdrawalUntilDay*4`, but day N begins at tick `(N-1)*4`
  (`clock.ts#clockAtTick`: `day = daysElapsed % 365 + 1`). The withdrawal is
  therefore blocked four ticks longer than stamped; the `headRemaining` arithmetic
  in `saleGateForHerd` repeats the same formula. Fix: use
  `yearIndex*1460 + (withdrawalUntilDay - 1)*4` in both places, matching the
  day-1 ordinal that `copperWithdrawalUntilDay` writes. Positive: a 28-day
  withdrawal stamped to end on day 29 clears at day 29's first tick. Negative: a
  withdrawal stamped for a future day still blocks.
- **SHP-04 (Medium):** the copper vet fee is posted without a cash check in
  `registry-livestock.ts#feedLivestock` and `registry-livestock-followups.ts#mineralsFollowup`,
  unlike `call-vet.ts#callVetLivestock` (`INSUFFICIENT_FUNDS`). Cash can go negative
  with no payable. Fix: post through `ledger.ts#payOrAccrue` (cash + accounts payable),
  as the fine path does. Positive: a cashless farm still gets the vet visit with a
  payable. Negative: sufficient cash posts one cash debit and no payable.
