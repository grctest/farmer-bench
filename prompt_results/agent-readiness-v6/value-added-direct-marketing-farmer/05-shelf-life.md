# Stage 5 - Shelf life

Does the Night pass apply one dated shelf-life haircut, keep spoiled goods observable,
and prevent spoiled goods from bypassing sale gates or being haircut twice?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `advanceProcessingNight` runs in the shared Night pass (`runNightDomainPasses`, `src/farmbench/engine/labor-system.ts`) | source-verified | pass |
| Reachable | only batches whose output lot still exists with positive quantity are active (`activeProcessingBatches`) | source-verified | pass |
| Executed - expiry | a batch past `produced + shelfLifeDays` is marked `spoiled` and its output lot value is cut by `SHELF_LIFE_SPOILAGE_SHARE` (60%), with a cash-neutral `losses`/`inventory` posting | source-verified | pass |
| Executed - once | a batch already `spoiled` is excluded, so the haircut posts at most once per batch | source-verified | pass |
| Effective - storage | shelf life includes the packaged bonus (`PACKAGED_SHELF_LIFE_BONUS_DAYS` 7) and the batch produced date; storage conditions are the batch record | source-verified | pass |
| Effective - sale gate | `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` for a spoiled batch or a lot past its batch expiry even before the Night marks it; every finished-good outlet calls it (`markets-specialty.ts:970`, `market-channels.ts:874`, `markets.ts:228`, `market-system.ts:1613`, `community.ts:451`) | source-verified | pass |
| Effective - disposal | `dispose_expired_finished_good` requires `batch.spoiled`, writes off the remaining book value plus the standard disposal charge once-keyed, removes the lot and the batch | source-verified | pass |
| Observable | deadline notice (`VALUE_ADDED_EXPIRY_DEADLINE` / `VALUE_ADDED_CURE_DEADLINE`) names `sell_direct`; expired notice names `dispose_expired_finished_good`; status shows spoilage share and enabling tool | source-verified | pass |
| Settled / durable | spoiled flag and haircut value persist; a second Night is a no-op | source-verified | pass |
| Invariants | `assertValueAddedState` bounds batches and output-lot consistency | source-verified | pass |

## Trace

- Night caller: `advanceProcessingNight` in `runNightDomainPasses`
  (`src/farmbench/engine/labor-system.ts`), owner-only farm runs included (no owner gate).
- Engine: `advanceProcessingNight` (`value-added-processing.ts:1029`),
  `finishedGoodSaleGate` (`:533`), `disposeExpiredFinishedGood` (`:1141`).
- Persisted state: `ProcessingBatchState.spoiled`, lot `valueCents`.
- Ledger/NAV: `losses` debit / `inventory` credit for the haircut; disposal adds
  `losses` + `cash` credit.
- Observation: Night notices and `get_value_added_status`.

## Notes

- The gate derives expiry from the batch dates, so there is no window where an
  expired lot is sellable just because Night has not run yet.
- The write-down and the lot value use the same share constant, so NAV and the ledger
  reconcile.
