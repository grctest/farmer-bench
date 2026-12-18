# Gate 3 - Progressive and bounded

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

Mite growth, starvation, queenless decline and winter loss must worsen under explicit clamps
with no instant reset and no unbounded integer.

## Trace tuple

- **Tool/action and schema**: `manage_bees` (`M/A/E`); the Night `apiary` tick.
- **Registration and availability predicate**: `manage_bees` always admitted; `apiary` slot
  assembled when the apiary catalog option is present.
- **Handler**: `registry-livestock-bees-actions.ts` (`treat`, `requeen`, `split`, `feed`).
- **Engine mutation**: `bees.ts#updateColony`, `#createApiarySystem`;
  `bees-winter-storage.ts#settleApiaryWinterAndStorage`;
  `apiary-quality.ts#varroaSeasonFactor`, `#varroaGrowthFactor`,
  `#varroaTreatmentGrowthFactor`; `calibrated-livestock.ts#winterLossFraction`.
- **Scheduler/Night caller**: `apiary` slot every phase; winter branches at day 365/60 night.
- **Persisted state**: `miteLevel`, `healthPct`, `population`, `honeyKg`, `waterL`,
  `winterFeedDeficitKg`, `starvationTicks`, `smokeTaintPct`, `storageDays`, `queenStatus`,
  `queenPopulationRecoveryCap`, `winterLossAppliedYearIndex`.
- **Observation/alert**: `apiaryAlerts`, `get_apiary_quality` (`miteDynamics`, `winterRisk`).
- **Recovery action**: treat/feed/requeen (Gate 7).
- **Buyer/disposal gate**: N/A for progression itself.
- **Ledger/NAV settlement**: health/population feed `valueCents`; grade feeds the NAV bucket.
- **Exact source symbols**: as above.
- **Evidence class**: source-verified.

## Published clamps

- Mite: `miteLevel = min(1, ...)`; health floor 0; health recovers `+1`/tick at or below the
  `0.5` gate (`bees.ts#updateColony`, `MITE_HEALTH_DEBIT_PER_TICK = 0.5`).
- Mite season: `varroaSeasonFactor` is a Gaussian around day 190 with a `0.08` winter floor;
  growth is `daily_mite_growth * season * MITE_SEASONAL_GAIN(26) / 4`; during a treatment the
  growth share is `0` for 42 days (`VARROA_TREATMENT_WINDOW_DAYS`,
  `VARROA_TREATMENT_GROWTH_SHARE`).
- Dearth: grace 28 ticks, then health `-0.25*(1-bloomMultiplier)` and population `*0.999`.
- Winter ration: `calibratedWinterRationKg()` = 60 lb / 2.20462 = 27.2 kg (the catalog
  `winter_feed_target_kg` 15 is ignored by `winterFeedRationKg`); daily ration
  `27.2 / winterPhaseCount * 4`.
- Starvation: health `-0.25`/tick and population `*0.998` for at most
  `WINTER_STARVATION_GRACE_TICKS = 28` ticks, then the counter stops.
- Winter assessment: `shortfallFraction = min(1, deficit/ration)`; health `-shortfall*100`,
  population `*(1-shortfall)`; deficit and starvation ticks cleared at day 365 and day 60 night.
- Winter loss: `winterLossFraction` = `clamp(0.3 + 0.2*feedShare + 0.25*miteShare + 0.15 if
  queenless, 0, 0.9)`, compared with a seeded uniform draw per colony.
- Smoke: `smokeTaintPct` clamped to `[0,100]`; storage days clamped to 365.
- Queenless: `queenlessMortalityRate = 1-(1-0.075)^(1/28)` per tick.
- Water: default 4 L, draw 1 L/tick, tool cap 300 L.

## Findings against this gate

1. **Free population reset after requeening (High, BE-13).** `manageBeesRequeue` writes
   `queenPopulationRecoveryCap: rules.starting_population` (20,000). The recovery branch in
   `createApiarySystem` runs for `queenStatus === 'queenright' || 'recovering'` while
   `population < cap`, and the cap is never cleared when the recovery window ends. A colony
   requeened once recovers 2%/day for free whenever population falls - through starvation,
   winter, or queenless loss - so the documented decline can be silently reset.
2. **Starvation damage stops at 28 ticks (Medium, BE-22).** After
   `starvationTicks >= WINTER_STARVATION_GRACE_TICKS` no further health or population is
   charged even though the colony stays without feed until the day-365 assessment. The
   assessment does not read the live reserve either; `feedDeficitAtLoss` is the accumulated
   deficit snapshot taken before the assessment clears it, so a colony with an empty reserve
   but a just-cleared deficit faces only the base winter-loss fraction.
3. **Drought dearth debits no health without a field seam (Low, BE-23).**
   `forageDearth` can be true from drought alone while `bloomMultiplier` stays `1`, making the
   health debit `0.25*(1-1) = 0`; only the `0.999` population decline applies.
4. **Storage-day reset at the year boundary (Low, BE-25).**
   `apiary-quality.ts#advanceHoneyStorage` sets `days = day === 1 ? 1 : min(365, days+1)`,
   so storage loss accumulation restarts every year while taint and grade persist.

Mite growth is monotonic and clamped; winter loss is clamped at 0.9; population and health
never go negative. Apart from the requeen cap, no path resets damage.

Result: **PASS with caveats** - the decay paths are progressive and clamped, but the requeen
cap is an unbounded free reset and starvation ceases to progress after the grace window.
