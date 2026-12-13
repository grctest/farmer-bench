# Gate 9 - Settled and durable

Verdict: **Functional.** Postings are single-shot and keyed and NAV reads the same lot values; no double-post was found for seed, drying, harvest or specialty settlement.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rollover),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `manage_storage`, `sell_spot`, `settle_specialty_contract` |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts`; `crop-completion-harvest.ts`; `storage.ts`; `markets-specialty.ts` |
| Engine mutation | balanced ledger entries; once-key stamps |
| Scheduler/Night caller | scheduler completion; Night |
| Persisted state | `ledger.postings`, lot state, markers |
| Observation/alert | notices |
| Recovery action | none needed |
| Buyer/disposal gate | settlement ticket / specialty |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` |
| Source symbols | `elevator.ts#buildSettlementTicket`; `drying.ts#dryerBatchOnceKey`; `crop-haul.ts#haulReceiptLotId`; `specialty-contracts.ts`; `scoring.ts#computeNav` |
| Evidence class | source-verified |

Durability checks: harvest lot id is deterministic (`L-<orderId>`); haul receipt is idempotent; dryer fuel/fee is once-keyed; specialty settlement consumes the lot so a replay has nothing left to settle; futures/limit notices are id-keyed. NAV reads booked lot values, and the sale price is `min(book value, engine quote)` so a sale cannot price above what NAV held (except the documented state-derived sugar-beet factor).

Not executed: no replay was run; these are source-derived assertions.
