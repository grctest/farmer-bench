# Ledger-cash reconciliation farmer audit

Agentic-readiness audit of FarmBench through one lens: **ledger cash always equals `finance.cashCents` after any posting**. Source-only audit of the current `realism_v1` tree; fixed setup seed 1, 365-day horizon. Runtime was **not re-probed** (no dispatcher probe, no test suite, no model provider) per the overnight re-run rules, so findings cite file/symbol pairs with live-caller chains rather than observed runs.

## Overall verdict

**Partially functional.** The equality check itself is live and enforced: `src/farmbench/engine/state/invariants.ts#assertLedger` compares `accountBalanceCents(ledger,'cash')` with `finance.cashCents` and runs from the hub on every tool commit, every Night-close tick and every persisted read. The weak points are that the ledger's `accounts[]` aggregate rows are never reconciled against the posting journal they summarize, and that operating-line/debt figures are not reconciled to their accounts.

Counts: **Critical 0, High 0, Medium 2, Low 3** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1. Orientation | [01-orientation.md](01-orientation.md) | Functional |
| 2. Spot cash posting | [02-spot-cash-posting.md](02-spot-cash-posting.md) | Functional |
| 3. Receivable posting | [03-receivable-posting.md](03-receivable-posting.md) | Functional (doc nuance `L-04`) |
| 4. Deferred pay and term loans | [04-deferred-pay-and-term-loans.md](04-deferred-pay-and-term-loans.md) | Functional (`L-02`) |
| 5. Night reconciliation | [05-night-reconciliation.md](05-night-reconciliation.md) | Functional (`L-03`) |
| 6. Balance computation | [06-balance-computation.md](06-balance-computation.md) | Weak aggregate authority (`L-01`) |
| 7. Hub assertion | [07-hub-assertion.md](07-hub-assertion.md) | Functional |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Source-verified; runtime not re-probed |

Method and limits: [verification.md](verification.md).

## Key call graph (source-verified)

- `postLedgerEntry` (`src/farmbench/engine/ledger.ts:147-257`) is the only journal writer; it validates entries, requires a balanced posting and calls `assertLedgerBalanced(next)` at `:255`.
- `assertLedgerBalanced` (`ledger.ts:429-459`) is called from `postLedgerEntry` and from the hub via `assertLedger` (`invariants.ts:1138`). The scripted runner also calls it at `src/farmbench/runner/scripted.ts:1380`.
- `accountBalanceCents` (`ledger.ts:409-426`) reads the aggregate `ledger.accounts[]` row - it does not sum `ledger.postings`.
- `assertLedger` also checks cash parity, unique posting ids, monotonic `nextPostingSequence`, and `term_loan` parity with `finance.termLoans` (`invariants.ts:1137-1175`).
