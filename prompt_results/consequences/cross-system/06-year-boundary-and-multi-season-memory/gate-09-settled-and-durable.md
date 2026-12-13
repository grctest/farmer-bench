# Gate 09 — Settled and durable

Payables, receivables, fines and NAV post once across snapshots, replay and terminal payout.

## Trace tuple

- **Public tool/action and schema**: year close, repayment, collections, terminal payout.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: finance handlers.
- **Engine mutation**: ledger postings, cash, obligations.
- **Scheduler/Night caller**: `finance`, `scoring`; [[src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight]].
- **Persisted state**: `LedgerState.postings`, cash, term loans, receivables, standing.
- **Observation/alert**: payables.
- **Recovery action**: pay.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]], [[src/farmbench/engine/scoring.ts#terminalSettlementPayout]], [[src/farmbench/engine/state/nav.ts#navFor]], [[src/farmbench/engine/state/nav.ts#terminalNavCents]].
- **Exact source symbols**: `postLedgerEntry` (`ledger.ts:147`), `postUncoveredObligation` (`obligations-night.ts`).
- **Evidence class**: source-verified.

## Assessment

- Uncovered obligations post a payable instead of vanishing at the boundary.
- `postLedgerEntry` is once-keyed, balanced and rejects a closed period; the invariant hub reconciles cash to the ledger and loans to `termLoans`.
- Receivables settle through `settleDueCollections` with buyer default markers.
- Terminal payout and terminal NAV use one basis tag (`navFor`/`terminalNavCents`), so holding and forced marks cannot mix.
- Snapshot digests bind state bytes.

**Result: PASS.**
