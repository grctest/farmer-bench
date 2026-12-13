# Gate 9 - Settled and durable (sorghum)

**Verdict: Pass (source-derived).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Harvest completion, sale, snapshot reload. |
| Registration and availability predicate | Work-order lifecycle; harvest requires the matching mature stand (`crop-completion-harvest.ts` :366-372, :278-300). |
| Handler | `crop-completion.ts#applyHarvestCompletion`; `crop-completion-harvest.ts#postHarvestLedger` (:247). |
| Engine mutation | Stand cleared, lot appended, history row, soil export, ledger post. |
| Scheduler/Night caller | `tick.ts#runTick`; `market-system.ts`. |
| Persisted state | Ledger, inventory, history, soil, NAV. |
| Observation/alert | Harvest/sale result data. |
| Recovery action | n/a. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `state/invariants.ts#assertStateInvariants`. |
| Exact source symbols | `postHarvestLedger` (:247-355); `harvest.ts#hasCombineLossApplied` (:42), `#combineLossAppliedOnOrder` (:53). |
| Evidence class | source-derived, not executed. |

## Once-only evidence

- The lot id derives from the work-order id and the stand is cleared in the same transition, so a repeated completion fails the stand-identity check instead of minting a second lot.
- Combine loss is marker-guarded; the ledger is append-only; NAV is recomputed from settled state.
- Sorghum has no N credit, so there is no credit double-post path.
- Seed is debited once at plant and again only for a real replant.

Duplicate completion and snapshot reload were not executed (not re-probed); the guarantee is source-level.
