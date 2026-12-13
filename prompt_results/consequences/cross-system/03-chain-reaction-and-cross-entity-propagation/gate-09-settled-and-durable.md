# Gate 09 — Settled and durable

Inventory, cash, receivables, liabilities, standing and NAV post once and survive replay.

## Trace tuple

- **Public tool/action and schema**: sale, processing, repair, water purchase, payroll, year close.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: handlers calling [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Engine mutation**: ledger postings, cash, standing.
- **Scheduler/Night caller**: `finance`, `scoring` in [[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]].
- **Persisted state**: `LedgerState.postings` with `onceKey`, `finance.cashCents`, obligations, `NeighbourState.standing`.
- **Observation/alert**: deadlines.
- **Recovery action**: pay/remediate.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]].
- **Exact source symbols**: `postLedgerEntry` (`ledger.ts:147`), `postUncoveredObligation` (`finance/obligations-night.ts`).
- **Evidence class**: source-verified.

## Assessment

- `postLedgerEntry` enforces balance, closed-period refusal, monotone posting ids and `onceKey` idempotency; the invariant hub reconciles cash to the ledger.
- Uncovered obligations are posted by the finance Night pass rather than silently dropped.
- Standing is a persisted neighbour field; the terms multiplier derives from it, so the same value prices every contract.
- Inventory removal and cash credit occur in one handler result, so a refused delivery removes no head and mints no cash.

**Result: PASS.**
