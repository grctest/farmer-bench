# Verification - winter colony survival

Source-only verification of the symbols the prompt names. No app, dispatcher
probe or model provider was run.

| Prompt symbol | Status | Evidence |
| --- | --- | --- |
| `calibrated-livestock.ts#apiaryWinterSurvivors` | Advisory only | 405-412; sole production use is the `APIARY_WINTER_LOSS` notice text (`bees.ts` 1585, 1632) |
| `calibrated-livestock.ts#CALIBRATED_APIARY` | Live band via the loss fraction | 375-386; `winterLossFraction` 453-470 uses `(min+max)/2` as its base; the 60 lb reserve is not used by the live ration (F37-01) |
| `bees.ts#createApiarySystem` day-60 penalty | Applied | `bees-winter-storage.ts` 56-70 with `day === nectarSeasonStartDay` (60) |
| `operational-rule-helpers.ts#beeFeedTicksRemaining` | Drives starvation | 78-92; `bees-winter-storage.ts` 72-88; persisted `bees.ts` 1525 |
| `apiary.json#colony` queen fields | Live | `annual_queen_failure_probability` 24, `queenless_population_loss_per_week` 25, `requeening_recovery_days` 26, `queen_population_recovery_rate_per_day` 27; consumed at `bees.ts` 1168-1192, 1392-1406, 924-925 |
| `observe.ts#buildObservation` winter surface | Partial | `get_apiary_quality` winterRisk/mite/feed fields (`foundation.ts` 757-870); feed and queenless alerts (`bees.ts` 854-978); no projected loss fraction |
| `input-schema-fallbacks.*` | Present | `manage_bees` accepts `colonyId`, `inventoryLotId`, `quantityKg`; winter climate is state-derived |

## Prompt-claim checks

- "day-1 queen checkpoint preempts orientation": stale - checkpoints are days
  30, 120 and 240 (`bees.ts` 1168).
- "nightly removal loop, starvation debits, requeening and varroa carryover
  resolved": confirmed in source (day-365 roll 1575-1636; starvation
  `bees-winter-storage.ts` 72-88; requeen 841-974; mite share
  `calibrated-livestock.ts` 466-469).
