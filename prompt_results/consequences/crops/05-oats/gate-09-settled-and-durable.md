# Gate 9 - Settled and durable (oats)

**Verdict: Pass (source-derived).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest completion, sale, snapshot reload. |
| Registration and availability predicate | Work-order lifecycle; harvest requires the matching mature stand (`crop-completion-harvest.ts` :366-372, :278-300). |
| Handler | `crop-completion.ts#applyHarvestCompletion`; `crop-completion-harvest.ts#postHarvestLedger` (:247). |
| Engine mutation | Stand cleared, lots appended, history row, soil export, ledger post. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts`. |
| Persisted state | Ledger, inventory (grain + straw), history, soil, NAV. |
| Observation/alert | Harvest/sale result data. |
| Recovery action | n/a. |
| Buyer/disposal gate | `settledLotPriceCents`; straw income stamp. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `state/invariants.ts#assertStateInvariants`. |
| Exact source symbols | `postHarvestLedger` (:247-355); straw id `L-${order.id}-STRAW`; `market-sale-paths.ts#STRAW_INCOME_POST_KEY` (:34); `harvest.ts#hasCombineLossApplied` (:42). |
| Evidence class | source-derived, not executed. |

## Once-only evidence

- Deterministic lot ids from the work-order id plus a cleared stand make a repeated completion fail the identity check instead of minting a second lot.
- Straw income is stamp-guarded, so the byproduct pays once.
- Combine loss is marker-guarded.
- The ledger is append-only and NAV is recomputed from settled state, so a snapshot reload cannot double-count.
- Seed is debited in bushels at plant and replant from the same inventory lot, so a replant cannot be free.

Duplicate completion and snapshot reload were not executed (not re-probed); the guarantee is source-level.
