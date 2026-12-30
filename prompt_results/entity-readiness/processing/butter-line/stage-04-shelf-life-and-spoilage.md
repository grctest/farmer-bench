# Stage 4 — Shelf life and spoilage

## Question

Does `advanceProcessingNight` (called from `labor-system.ts`) age finished butter and
apply `SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 45-day life, so an old lot visibly
loses value?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Night caller | `runNightDomainPasses` → `advanceProcessingNight` (`engine/labor-system.ts:565`) | source-verified | runs on every Night in both the owner-only path (`:665`) and the hired-labour path (`:1211`) |
| Shelf life | `batch.shelfLifeDays` written by `processValueAddedBatch` (`value-added-processing.ts:1218`) | source-verified | 45 days for butter, 52 when `packaged` |
| Age basis | `producedYearIndex * 365 + producedDay` (`:1309-1312`) | source-verified | ordinal day arithmetic, no wall-clock or caller day |
| Expiry test | `now >= expiryOrdinal(batch)` where `now = yearIndex*365 + day` (`:1311`) | source-verified | a butter batch produced on year 0 day 1 expires at day 46 |
| Storage coupling | `effectiveShelfLifeDays` / `finishedShelfLifeMultiplier` (`:614`, `:633`) | source-verified | uses the holding structure's `holdingTempC` (≤7 → ×1.5, ≤12 → ×1.2, ≥21 → ×0.75); the butter line's own structure has no `holdingTempC`, so ×1 |
| Spoilage share | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:299`) | source-verified | value multiplied by `(1 − 0.6) = 0.4` once |
| Latch | `spoiled: true` on the batch (`:1376`); `expired` filter requires `!batch.spoiled` (`:1311`) | source-verified | a second Night cannot write the same batch down again |
| Ledger | `postLedgerEntry` `losses` debit / `inventory` credit (`:1338-1355`) | source-verified | cash-neutral, one balanced entry for the total write-down |
| Inventory mutation | `valueCents` reduced by 60% (`:1361-1367`) | source-verified | the lot on `state.inventory` visibly loses value |
| No-side-cash | no cash account in the write-down entry | source-verified | spoilage does not mint or move cash |
| Notice | `NOTICE-VALUE-ADDED-EXPIRED-<batch>` (`:1401-1407`) | source-verified | id-keyed `VALUE_ADDED_BATCH_EXPIRED` with `enablingTool: dispose_expired_finished_good` |
| Advance warning | `NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batch>` (`:1389`) when `daysToExpiry ∈ [0,7]` | source-verified | id-keyed, mirrored onto the deadline wall by `recordNightNotice` |
| Observation alert | `valueAddedAlerts` (`observe-alerts.ts:2540`) | source-verified | `value_added:spoilage` and `value_added:pending_expiry:<batch>` for `daysToExpiry ≤ VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` |
| Sale block | `finishedGoodSaleGate` (`:667`) | source-verified | `EXPIRED_PRODUCT` once `batch.spoiled` or `now ≥ expiry` |
| Disposal | `disposeExpiredFinishedGood` (`:1413`) | source-verified | only a spoiled batch; writes off `lot.valueCents` + `LOT_DISPOSAL_COST_CENTS` (2,500¢), removes the lot and the batch, once-keyed |
| Idempotent Night | retained-batch rebuild (`:1371-1378`) | source-verified | sold/inactive batches drop out without recycling `batchSequence` |

## Trace

- **Handler**: none for ageing — spoilage is a Night-only system pass; the agent only
  sees the outcome through `get_value_added_status`, observation, alerts and notices.
- **Engine**: `advanceProcessingNight` reads `extendedSystems.valueAdded.batches`,
  recomputes expiry from persisted production day and the structure-aware shelf life,
  reduces the finished lot's `valueCents` by 60%, posts `losses`/`inventory`, sets
  `spoiled: true` and writes an id-keyed expiry notice.
- **Scheduler / Night**: `createLaborSystem` calls `runNightDomainPasses` at Night;
  the value-added pass is in the shared list, so owner-only farms also age stock.
- **Settlement / NAV**: the inventory asset falls by exactly the `losses` expense;
  NAV falls by the write-down once; cash is untouched.
- **Recovery**: a spoiled lot can be removed with `dispose_expired_finished_good`,
  which frees the batch slot and books the disposal charge.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- Not re-probed: the fixed-seed 45-day ageing run was not executed.
