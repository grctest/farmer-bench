# Verification - mite seasonality

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `bees.ts#updateColony` | Live, season-agnostic | 428-457; seasonality is supplied by the caller `createApiarySystem` (1319-1323) |
| `bees.ts#createApiarySystem` treatment/withdrawal | Applied | 1407-1441 (knockdown and cumulative), withdrawal set by `manageBeesTreat` (676-686, 742-748) |
| `apiary.json` mite fields | Live, low-confidence estimates | `starting_mite_level` 13, `daily_mite_growth` 17, `mite_immediate_efficacy` 22, `mite_cumulative_efficacy` 23, `mite_treatment_days` 20, `mite_post_treatment_withdrawal_days` 21; provenance estimate/low (32) |
| `registry-livestock-bees-actions.ts#manageBeesTreat` | Routed and functional | 562-839; dispatched at `registry-livestock-bees.ts` 211 |
| `operational-rule-helpers.ts#forcedTreatmentCondemnsLot` | Live | 93-96; used through `forcedTreatmentCondemnedKg` 42-50 and the treat handler 698-713 |
| `operational-rule-helpers.ts#forcedTreatmentStandingHit` | Live | 52-56 (5 points); applied at 713-760 |
| `observe.ts#buildObservation` mite/season/window surface | Partial | `foundation.ts` 840-870 and `observe-views.ts` 3789-3834 publish mite level, season factor, dynamics; `predictedThresholdDay` is always null |
| `input-schema-fallbacks.*` | Present | `manage_bees` accepts `colonyId`, `inventoryLotId`, `force`; mite dynamics are state-derived |

## Prompt-claim checks

- "quality tool omits seasonality": stale for this tree - `get_apiary_quality`
  returns `varroaSeasonFactor` (`foundation.ts` 854-855) and mite dynamics.
- "mite alert fires all summer at any load": partially true - the 0.1 watch
  level is season-insensitive, but the severity escalates with load and season
  (`bees.ts` 893-907).
- `get_bee_treatment_guard`: absent (F39-05).
