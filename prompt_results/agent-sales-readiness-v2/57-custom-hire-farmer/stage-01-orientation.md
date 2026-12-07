# Stage 1 - Orientation

Does `buildObservation` surface custom-work offers, licence, rate and phase caps?

## Gate verdict

**Partially functional.** Posted offers surface with rate, units, licence flag, buyer standing and
remaining season cap. Neighbour-authored offers do not surface, and the per-phase remaining cap is
not shown.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Public read | `get_observation` customHire slice | `src/farmbench/engine/observe-views.ts:1310-1331` | source-verified |
| Offer source | posted `custom_offer:` entries only | `src/farmbench/engine/finance.ts:51-73` | source-verified |
| Rate / units | `rateCents`, `units` mapped per offer | `observe-views.ts:1312-1318` | source-verified |
| Licence | `licenceRequired` mapped | `observe-views.ts:1316` | source-verified |
| Buyer standing | `customWorkBuyerStanding` | `src/farmbench/engine/finance.ts:267-269` | source-verified |
| Cap | season remaining only, null if no ancillary state | `observe-views.ts:1323-1328` | source-verified |
| Enabling tools | settlement offers -> `record_ancillary_income`; slice -> `post_custom_offer` | `observe-views.ts:1317`, `:1329` | source-verified |
| Neighbour offers | not in observation | `src/farmbench/engine/custom-job-market.ts:222-276` | source-verified |

## What works

- An agent that has posted an offer sees its id, rate, units, licence requirement and the
  enabling tool.
- Buyer standing and season cap are exposed when ancillary state exists.

## What is broken

- A fresh opening has no posted offers, so `slices.customHire` is absent even though neighbour
  jobs exist in the accept path (F57-06).
- `capCents` reports the season remainder, not the phase remainder that actually truncates the
  next settlement (`finance.ts:2578-2589`).

## Fix

Surface `publishedCustomJobOffers` (neighbour + posted) and both `remainingPhaseCapCents` and
`remainingSeasonCapCents`, each with its enabling tool.
