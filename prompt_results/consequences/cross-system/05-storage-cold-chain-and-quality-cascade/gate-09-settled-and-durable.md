# Gate 09 — Settled and durable

Lot removal, energy/fee, cash, receivable, liability and NAV post once and survive replay.

## Trace tuple

- **Public tool/action and schema**: drying, disposal, sale, processing, year close.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: handlers calling [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Engine mutation**: postings and cash.
- **Scheduler/Night caller**: `finance`, `scoring`.
- **Persisted state**: `LedgerState.postings` (`onceKey`), cash, obligations.
- **Observation/alert**: payables.
- **Recovery action**: pay.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]].
- **Exact source symbols**: `postLedgerEntry` (`ledger.ts:147`), `elevatorSettlementTicketId` (`elevator.ts`).
- **Evidence class**: source-verified.

## Assessment

- Drying energy/drying fees, disposal losses, processor cash and elevator settlement post through the balanced, once-keyed ledger.
- The elevator ticket id is derived from persisted lot/settlement state, not a caller price.
- Lot quantity removal and cash credit happen in one handler result.
- The invariant hub reconciles cash to the ledger and unique posting ids.

**Result: PASS.**
