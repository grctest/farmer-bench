# Verification - closed-period ledger integrity

## What was verified

- `postLedgerEntry` validates entry shape and equality of debit/credit totals before returning state, then calls `assertLedgerBalanced(next)` (`ledger.ts:147-257`).
- `assertLedgerBalanced` has live callers: `postLedgerEntry` (`255`), the invariant hub (`invariants.ts:1130`), scripted runner (`scripted.ts:1339`), plus tests.
- `trialBalanceCents` is consumed by `get_balance_sheet` (`finance-tax.ts:470`) and the close response (`449`).
- `closePeriod` posts income/expense to retained earnings and sets `closed: true` + `closedAtTick` (`ledger.ts:502-549`).
- The `close_period` tool stores `{ ...ledger, closed: false }` (`finance-tax.ts:424-428`), defeating the post-close guard.
- No persistent closed-period status is exposed by `get_balance_sheet` or `get_credit_status`.
- Committed tests exist at `tests/unit/engine/ledger.test.ts` and `tests/property/engine/ledger.test.ts`.

## What was not verified

- No 365-day run, no tool-level post-close invocation, and no dispatcher probe were executed. Runtime is **not re-probed**. No model provider was invoked.
- Tests were located and read for names, not executed.

## rg queries used

- `closePeriod|trialBalanceCents|assertLedgerBalanced|\.closed\b|closedAtTick` over `src/farmbench` (27 matches).
- `get_credit_status` over `src/farmbench` (4 matches).
- `closed|closePeriod|unbalanced|assertLedgerBalanced` over `tests/unit/engine/ledger.test.ts`.

## Evidence summary

Source-verified: 3 findings (1 High, 1 Medium, 1 Low). Committed-artifact: the ledger unit/property tests. The balance invariant was found fully functional.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime result: not re-probed.
