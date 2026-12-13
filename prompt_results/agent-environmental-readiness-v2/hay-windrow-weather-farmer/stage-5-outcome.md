# Stage 5 - Outcome

Does a fixed-seed year show a real feed, cash or loss delta, and are forged moisture labels
rejected?

## Public surface

- Cash: `sell_forage`, the Night emergency-feed purchase, storage cost at baling.
- Feed: `manage_forage action=budget`, `forageCoverDays`, `forageBudgetClosure`.
- Loss: `advanceForageNight` spoilage/combustion, `forageAlerts`.
- NAV: inventory lots are priced in `src/farmbench/engine/scoring.ts#collectRawSums`
  (inventory `valueCents` + herd feed reserves).
- Counterfactual evidence: `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.

## What the design docs promise

`lat.md/environmental-systems.md#Environmental readiness integration`: calibrated
environmental effects settle in a 365-day run and the committed evidence is the paired lens
set in `lat.md/scoring#NAV and counterfactual evidence`. `lat.md/crops.md#Forage enterprise`:
the feed budget closes against real hay/silage stock, and consumption expenses the stored
lot's book value.

## Source trace

- Real deltas exist in source: baling charges `storage.costCentsPerKg × quantityKg` to the
  `storage` expense account; testing charges 4,500 cents to `crop_protection`; spoilage and
  combustion reduce inventory; the Night budget purchase debits `inventory` and credits cash
  at 30 ¢/kg (`NOMINAL_FEED_VALUE_CENTS_PER_KG`); sales credit cash through `sellSpotLot`;
  combustion posts a `losses` debit.
- Forged labels: `manage_forage` accepts no moisture, quality or price argument - the windrow
  moisture comes from weather and the Night cure, and the bale price factor comes from the
  settled order. `sell_forage` ignores caller prices and derives the price from the catalog
  plus the lot's RFV and spoilage.
- Counterfactuals: the only forage-related lenses in `COUNTERFACTUAL_LENSES` are sale-side
  hay-lot value lenses (`58-forage-seed-byproduct-farmer`, `v6-feed-safety-hold-farmer`).
  There is no enterprise-level careful-vs-neglect lens for cut/cure/bale.

## What works

- The seam produces real inventory, real cash costs and real book-value changes; the feed
  budget read and the Night purchase close the winter-feed loop.
- Forged moisture/quality/price labels are ignored: no public argument reaches windrow
  moisture, lot quality or sale price.
- A fixed-seed year is deterministic: curing is weather-deterministic and every random draw is
  keyed by seed/stream/day/lot id.

## What is broken or missing for an AI agent

1. **No enterprise counterfactual (Medium).** Without a forage-enterprise lens, the
   careful-vs-neglect delta for this seam cannot be priced in the validity evidence, so the
   "real delta" claim rests on source reasoning only. The prompt's implementation notes say a
   forage counterfactual is still missing.
2. **Payoff is capital-gated (Medium).** The starting fleet has no mower, rake or baler
   (`src/farmbench/catalog/data/equipment.json` `starting_fleet`); mowing needs
   `forage_cutter` (1,200,000 cents) and baling `baler_hay_equipment` (3,500,000 cents), both
   with a 7-day lead time. Against hay at 18 ¢/kg and one cut per field per year, payback in a
   365-day run is not demonstrated and depends on many fields cut.
3. **Season horizon (Medium).** From a day-1 opening with no stand, the fall-planted forage
   crops mostly mature after year 0 (stage 2), so the in-year cash delta is small unless
   pasture is cut.
4. **Free parallel path (Medium).** `manage_pasture cut` mints hay with no cost or gate, so a
   fixed-seed year can show hay inventory that never passed through this seam.
5. **Auto-spend without consent (Low).** Once a budget is set, the Night closure spends cash
   automatically and only once per year.

## How to fix

- Add a forage-enterprise counterfactual lens (careful: cut/cure/bale early vs control: delay
  or skip) to `COUNTERFACTUAL_LENSES`.
- Put a mower and baler on the starting fleet, or make a contractor/custom-hire forage path
  reachable so year-1 cutting does not require six figures of capital.
- Make a forage crop cuttable in year 0, or seed an alfalfa stand in the opening.
- Price or retire the pasture-cut shortcut (stage 2).
- Make the automatic feed purchase visible in the budget response and cap it by cash.
