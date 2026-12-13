# Gate 09 — Settled and durable

Head/lot removal, fine, payable and NAV post once and survive replay/year rollover.

## Trace tuple

- **Public tool/action and schema**: sale, processing, treatment, disposal, year close.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: handlers calling [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Engine mutation**: ledger postings, cash, payables.
- **Scheduler/Night caller**: `finance`, `scoring`.
- **Persisted state**: `LedgerState.postings` (`onceKey`, `POST-<n>`), obligations, cash.
- **Observation/alert**: payables.
- **Recovery action**: pay.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]], [[src/farmbench/engine/scoring.ts#scoreFarmRun]].
- **Exact source symbols**: `postEvasionFine` (`livestock-sale-gate.ts:345-455`), `postLedgerEntry` (`ledger.ts:147`).
- **Evidence class**: source-verified.

## Assessment

- The evasion fine debits `fines` for the full amount, credits cash for what is affordable and credits `accounts_payable` for the remainder (`livestock-sale-gate.ts:391-411`); the once key prevents a retry from double-posting. The prior finding that a partial-cash fine was permanently forgiven is **resolved** by this payable leg.
- Processor, treatment and disposal postings are balanced and once-keyed.
- Inventory/head removal and cash settlement occur in one handler result.
- The invariant hub reconciles ledger cash to `finance.cashCents`.

**Result: PASS.**
