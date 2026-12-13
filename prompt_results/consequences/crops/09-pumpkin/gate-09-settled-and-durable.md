# Gate 9 - Settled and durable

Verdict: **Functional.** Harvest labour, holding write-down, sale and disposal post once through keyed paths and NAV reads the same values; the failed-lot amount is wrong (P2) but posted once.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rollover),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `manage_storage`, `sell_spot`, `settle_specialty_contract` |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts`; `advanceStoredCropQuality`; `markets-specialty.ts` |
| Engine mutation | balanced ledger entries; inventory decrement; once-key stamps |
| Scheduler/Night caller | scheduler completion; Night |
| Persisted state | `ledger.postings`, lot state, batch records |
| Observation/alert | notices |
| Recovery action | none needed |
| Buyer/disposal gate | settlement |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `scoreFarmRun` |
| Source symbols | `harvest.ts#harvestToInventory` (deterministic lot id), `drying.ts#dryerBatchOnceKey`; `postharvest.ts` batch lifecycle; `specialty-contracts.ts`; `scoring.ts#computeNav` |
| Evidence class | source-verified |

Checks: harvest lot id is deterministic; holding write-down is a single Night writer per lot record; disposed batches retain the high-water id mark; specialty settlement consumes the lot. NAV reads booked values and the sale price is bounded by the engine quote.

Not executed: no replay; assertions are source-derived.
