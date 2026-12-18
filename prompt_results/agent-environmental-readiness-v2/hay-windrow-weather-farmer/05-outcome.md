# Stage 5 — Outcome

**Question.** Does a fixed-seed year show a real feed, cash or loss delta, and are forged
moisture labels rejected?

Design intent: `lat.md/crops.md#Forage enterprise` — `sell_forage` settles at the catalog
price adjusted by recorded RFV; `lat.md/environmental-systems.md#Environmental readiness
integration` — environmental quality reaches NAV through the signed bucket and paired
counterfactuals in `evaluateEnvironmentalLenses`; `README.md` — scoring is NAV at year end.

## What works (source-verified)

- **Cash delta.** `src/farmbench/tools/registry/markets.ts#sell_forage` finds the lot by
  id/product, runs `lotConsumptionBlock`, lien and contract-review gates, checks the
  forage wet-bale block, then settles through `settledLotPriceCents` using the catalog
  `hay`/`silage` price, the published RFV factor and the spoilage share. Caller prices are
  ignored. `src/farmbench/engine/forage.ts#baleForage` itself posts a storage cost
  (0/0/2/1 cents per kg for barn/field/bag/bunker) through a balanced ledger entry, so
  storage choice changes cash.
- **Feed delta.** `forageCoverDays` and `availableForageKg` read the ordinary inventory
  rows minted by the bale; `forageBudgetClosure` counts usable hay/silage stock, and
  `applyForageBudgetClosure` buys the exact shortfall at `NOMINAL_FEED_VALUE_CENTS_PER_KG`
  with a ledger debit and a `FORAGE_FEED_COVER_SHORTFALL` notice once per year. Winter
  rations consume the stored lot's book value later in the herd tick
  (`lat.md/crops.md#Forage enterprise`).
- **Loss delta.** Nightly spoilage consumes inventory quantity; combustion posts a
  `losses`/`inventory` ledger pair and a notice; the mustiness grade cap docks the bale's
  sale grade. Fixed-seed determinism is preserved because every draw uses
  `uniform(seed, 'forage' | 'forage.spoilage' | 'forage.combustion', ...)` and the cut
  moisture uses `dailyWeather(seed, day)`.
- **Forged labels are inert.** Moisture/quality live on the engine windrow record written
  by `beginForageCut` and `cureWindrowDay`; the work-order `effectData` carries no moisture
  or quality field, and `sell_forage` ignores caller prices. A caller cannot manufacture
  a dry bale by declaring one.

## Gaps

1. **[Medium] No paired hay/weather counterfactual is published.**
   `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
   contains a single forage-related entry, `58-forage-seed-byproduct-farmer`, built by
   `saleLens(...)` with synthetic `hay` lots (`valueCents` 120,000 vs 25,000) and no
   weather/windrow step. There is no `hay_dry_cured`/`hay_rained_on` pair comparing a
   forced-rain cure with a dry cure, no feed-cover delta and no combustion delta. So the
   "weather → NAV" claim for this lens is asserted in
   `lat.md/environmental-systems.md#Environmental readiness integration` but not
   evidenced in the committed lens set. See F5.
2. **[Medium] The bale-window estimate used to plan the outcome is derived from future
   truth**, not the banded forecast the design promises (F2), and the status read throws
   in the last six days of every year (F1) — precisely when final feed-cover and sale
   decisions are made.
3. **[Low] A worst-case wet bale is only bounded per night (20%)**, not in cumulative
   exposure, and the sale block cannot fire for an engine-minted bale (F7). The agent's
   downside is therefore under-disclosed even though it is real.
4. **Runtime not re-probed.** Per operator constraint no fixed-seed dispatcher run was
   executed; the NAV/cash deltas above are inferred from settlement code, not measured
   in this session.

## Fix

- Add a `hay_dry_cured`/`hay_rained_on` lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` that
  runs the real `beginForageCut` → `advanceForageNight` → `baleForage` chain on two
  forced-weather arms and prices the NAV/feed-cover/combustion delta; regenerate the
  reference artifact.
- Fix the year-end forecast and use `forecastWeatherWithConfidence` in status/observation
  so the projected outcome carries uncertainty.
