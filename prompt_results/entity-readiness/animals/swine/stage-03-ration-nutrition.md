# Stage 3 - Ration and nutrition (good and bad)

**Status: Partially functional (source-verified).** The four-part swine card and the missing-component penalty are live, and heat depresses intake. The named mycotoxin hazard table never matches a catalog product id, so DON refusal is driven only by moisture/quality assays.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Four required components: cattle-grain, soy-meal, fodder-roots, mineral-mix; silage is a substitute | `manage_livestock action:feed` | `livestock-ration.ts#SPECIES_RATIONS.swine`; `#evaluateRation` | `herd.feedLot.components` | feed result | output multiplier | source-verified |
| Missing soy/mineral cuts gain and health | `feed`, Night | `evaluateRation` (`outputMultiplier` 1 / 0.7 substitute / 0.45 incomplete); `livestock-husbandry.ts#herdDiscipline` (`yieldMultiplier *= 0.85/0.6`, notice); `livestock-tick.ts#advanceHerdForTick` | feedLot | "incomplete swine ration" notice | growth/health | source-verified |
| Heat depresses intake from 32 C | tick | `#heatIntakeFactor`, `#heatFactorForHerd` | derived | heat notice | gain/yield | source-verified |
| 2.5 kg/day, 0.85 kg gain, FCR 3.0 move weight | tick/conversion | `animals.json` daily feed; `livestock-growth.ts#SPECIES_GROWTH_CURVES.swine`; `calibrated-livestock.ts#calibratedFeedConversionRatio` in `finalizeHerdTick` | `avgWeightKg` | `get_herd_status` | live value | source-verified |
| Piglet colostrum window | `give_colostrum` | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS=2`, `#colostrumStatus`, `#colostrumMortalityInputs` consumed by `livestock-tick-helpers.ts#herdSufficiency` (2 % newborn mortality) and the dam-disease leg | `herd.colostrum` | `give_colostrum` alert | neonatal mortality | source-verified |
| Water matters as much as feed | `manage_water`, tick | `livestock-tick-helpers.ts#herdSufficiency` min(feed, water), `updateLivestock` usable share | reserves | reserve alerts | production/condition | source-verified |
| Abrupt switch acidosis | `feed` | `#rationSwitchPenalty` (0.6 health/day, 7 days) in `herdDiscipline` | last ration change | acidosis notice | health | source-verified |
| Moldy/DON lot refusal | `feed` | `livestock-depth.ts#feedHazard` keyed on `moldy grain`/`urea`/`whole cottonseed`/`nitrate-rich forage`; callers pass `lot.productId` (`livestock-tick.ts:1421`, `livestock-movements.ts:567`); `feedSafetyAssay` moisture/quality path; `feedHazardHealthFactor` | lot assay | FEED_HAZARD_LOT notice | health | source-verified |

## Trace

Feeding resolves the lot, unions the declared components, scores completeness, and
refuses an incomplete card unless the agent opts into the haircut
(`allowIncompleteRation`) or a strict policy is not set. A forbidden or hazardous
component is refused separately. The nightly discipline pass re-reads the persisted
component list (never a caller label) and multiplies gain/yield. Colostrum is a
2-day window with a reserve; unfed newborns raise mortality. Water sufficiency is
the minimum of feed and usable water.

## Findings

- **SW-M3 (Medium):** the mycotoxin hazard table is unreachable from real lots.
  `feedHazard` matches literal ingredient names (`moldy grain`, `urea`,
  `whole cottonseed`, `nitrate-rich forage`) but both live callers pass
  `lot.productId` (catalog ids: `hay`, `cattle-grain`, `soy-meal`, ...), so a moldy
  grain lot never hits the 5 kg cap. In addition the caller maps any hazard to
  `feedHazardHealthFactor(4 or 2, 1)`, which clamps to `0` for both, collapsing a
  medium hazard to full loss. Fix: key the hazard table on product ids (or on the
  lot's contamination kind), and pass a real tolerance so medium and high differ.
  Positive: a `moldy`-assay grain lot is capped and health falls gradually.
  Negative: a clean lot keeps factor 1.
- **SW-M4 (Medium):** the weaning floor is 2.45 kg, not the documented 7 kg.
  `weanEligibility` uses `weanWeightKg * WEAN_MIN_WEIGHT_SHARE` = 7 x 0.35. Fix:
  use the species wean weight directly for swine (or publish the 35 % floor as
  intent). Positive: a 3 kg piglet is refused. Negative: a 7 kg piglet weans.
