# Stage 2 - Daily generation and storage dynamics

## Verdict: fully functional (with a disclosure caveat)

Generation is credited from the single herd-manure pool delta, capacity clamps
to headroom, the stockpile overflow fine is charged once per overflow episode
with a notice, and the mass ledger balances against the facility levels across
ticks and year boundaries.

## Evidence matrix

| Gate | Tool/action | Availability | Handler | Engine mutation | Night caller | Persist / invariant | Observation | Ledger | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | none (automatic) | facilities present | `advanceManureStorageNight` | fills headroom from `manureReconciliation().fillKg`; clamps overflow | `createFinanceSystem` night composer | `massLedger.filledKg/clampLossKg`; `assertManureStorageMassConservation` | `MANURE_OVERFLOW` notice | overflow fine to `fines` | `manure-storage.ts:558-700`; `finance-system.ts:198`; `manure-invariants.ts:322-...` | source-verified |
| Effective | `manage_manure action:status` | always | status case | reads `dailyManureKg` and `manureReconciliation` | n/a | reads persisted levels | labelled `calibrated_per_head` vs `herd_pool_delta` | n/a | `manure-storage.ts:527-535,446-465`; `manure-storage.ts:124-173` | source-verified |
| Durable | n/a | n/a | n/a | year boundary uses `clock.yearIndex*365+day` only for compost age | n/a | levels and ledger survive ticks | n/a | n/a | `manure-storage.ts:645-650` | source-verified |

## Trace

- Generation authority is the herd-pool delta (`fillKg = max(0, herdKg - lastHerdKg)`), not the calibrated per-head estimate; the status tool publishes both with explicit estimator labels so a reader cannot confuse them.
- `acceptedKg = min(generation, capacityHeadroomKg)`; `clampLossKg` is removed from the herd pool after the fill, so overflow cannot accumulate in the pool forever.
- The overflow fine is charged once per facility per overflow episode; `manureOverflowMarks` is cleared only when level falls to <= 90% of capacity (`manure-storage.ts:589-622`). A stockpile that stays full for a season pays 8,000 ¢ once. This is a design characteristic, not asserted as a defect.
- Accepted mass is not removed from the herd pool (the storage level is a reconciled shadow of the pool); every draw (`haulManure`, `buildCompostPile`, `applyManure`) requires and debits both views, so mass cannot be spent twice. `manureReconciliation` exposes both totals.
