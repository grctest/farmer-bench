# Gate 9 - Settled and durable

Verdict: **Functional for the paths that exist.** Harvest, sale, dock and disposal post once through keyed paths and NAV reads the same lot; storage/heating postings cannot occur because the lot is refused.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rollover),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `sell_spot`, `manage_storage`, disposal |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts`; `markets-tool-sell-spot.ts`; `postharvest.ts` disposal |
| Engine mutation | balanced entries; inventory decrement; once-key stamps |
| Scheduler/Night caller | scheduler; Night |
| Persisted state | `ledger.postings`, lot state, batch records |
| Observation/alert | notices |
| Recovery action | none needed |
| Buyer/disposal gate | settlement |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `scoreFarmRun` |
| Source symbols | `harvest.ts#harvestToInventory` (deterministic lot id), `drying.ts#dryerBatchOnceKey`, `crop-haul.ts#haulReceiptLotId`, `scoring.ts#computeNav` |
| Evidence class | source-verified |

Checks: harvest lot ids are deterministic; sales consume the lot so a second sale fails; disposal keeps the batch high-water mark; NAV reads booked lot values and the sale price is bounded by the engine quote.

Not executed: no replay; assertions are source-derived.
