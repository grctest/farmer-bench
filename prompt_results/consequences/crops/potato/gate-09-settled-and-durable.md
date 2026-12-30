# Gate 9 — Settled and durable

**Verdict: Fully functional (source-verified).** Potato seed, input, spray,
storage, sale, disposal and receivable postings flow once through
`postLedgerEntry`; NAV and invariants resolve. No double-post path was found in
source. No runtime replay probe was run.

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `plant_field` · `spray_field` · `harvest_field` · `store_root_crop` · `manage_storage` · `sell_spot` / `sell_direct` / `settle_specialty_contract` · `donate_produce` / `force_sale` |
| Registration/availability predicate | `TOOL_REGISTRY`; `availableToolsForState` |
| Handler | handlers above; ledger writes via `postLedgerEntry` |
| Engine mutation | ledger entries, `state.finance.cashCents`, `state.market.receivables`, `state.inventory` consumption |
| Scheduler/Night caller | `scheduler/index.ts#applyCropWorkOrderCompletion`; `tick.ts#runTick`; `ledger.ts#postLedgerEntry` |
| Persisted state | `state.ledger`, `state.finance`, `state.market.receivables`, `state.inventory` |
| Observation/alert | `get_finance_status` / `get_market_status` |
| Recovery action | `sell_spot`, `settle_specialty_contract`, `disposeRefusedLot` |
| Buyer/disposal gate | `settledLotPriceCents`, `potatoOutletGradeDecision`, `disposeRefusedLot` (once-keyed) |
| Ledger/NAV settlement | `postLedgerEntry`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `assertStateInvariants` |
| Exact source symbol + evidence class | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`, `engine/food-safety.ts#disposeRefusedLot` — **source-verified** |

## Evidence

- `applyHarvestCompletion` posts the harvest-side ledger entries (seed/input
  already settled at planting) through `postLedgerEntry`; the completion clears
  the stand so a replay cannot re-credit the same harvest. **source-verified.**
- `disposeRefusedLot` is once-keyed, so a repeated disposal does not double
  charge. **source-verified.**
- `settledLotPriceCents` consumes the lot via `consumeInventoryQuantity` and
  posts the sale precisely once in the same handler; `sell_spot` refusal paths
  (`NO_CONTRACT`, `UNACCEPTED_GRADE`) return before any ledger write.
  **source-verified.**
- `computeNav` / `forcedLiquidationNav` price surviving potato inventory and
  receivables; `assertStateInvariants` checks inventory quantities and
  ledger balance conservation. **source-verified.**

## Caveats

- Not runtime-replayed; the "exactly once across duplicate scheduler completion
  and replay" assertion is source-derived only.
- `buildSettlementTicket` is grain-bushel oriented and is not the potato
  settlement path.
