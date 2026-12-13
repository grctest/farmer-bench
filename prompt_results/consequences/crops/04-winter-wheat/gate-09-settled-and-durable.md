# Gate 9 - Settled and durable (winter wheat)

**Verdict: Pass (source-derived).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Cross-year harvest completion, sale, snapshot reload. |
| Registration and availability predicate | Work-order lifecycle; harvest requires the matching stand (`crop-completion-harvest.ts` :366-372). |
| Handler | `crop-completion.ts#applyHarvestCompletion`; `crop-completion-harvest.ts#postHarvestLedger` (:247). |
| Engine mutation | Stand cleared, grain and straw lots appended, history row, soil export, ledger post. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts`. |
| Persisted state | Ledger, inventory (grain + straw), history, soil, NAV. |
| Observation/alert | Harvest/sale result data. |
| Recovery action | n/a. |
| Buyer/disposal gate | `settledLotPriceCents`; straw income stamp. |
| Ledger/NAV settlement | `postLedgerEntry`; `scoring.ts#computeNav`; `state/invariants.ts#assertStateInvariants`. |
| Exact source symbols | `postHarvestLedger` (:247-355); straw lot id `L-${order.id}-STRAW` (:344-355); `market-sale-paths.ts#STRAW_INCOME_POST_KEY` (:34), `#strawIncomeAlreadyPosted` (:250); `harvest.ts#hasCombineLossApplied` (:42). |
| Evidence class | source-verified. Runtime not re-probed. |

## Once-only evidence

- Grain and straw lot ids are derived from the work-order id, so a replay of
  the same completion cannot mint a second lot; the stand is cleared in the
  same transition, so the identity check throws on any repeat.
- Straw income is guarded by the `straw-bedding:other_income` stamp, so the
  byproduct pays once even if a sale path is retried.
- Combine loss uses the single-writer `combineLossApplied` marker.
- The ledger is append-only and `postLedgerEntry` is keyed by the order; NAV is
  recomputed from settled state, so a snapshot reload cannot double-count.
- Autumn costs (year 1) and summer revenue (year 2) are separate postings on
  the same run ledger; no rollover reset was found.

Duplicate completion, reflection retry and snapshot reload were not executed
(not re-probed); the above is the source-level guarantee.
