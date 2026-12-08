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

## Enhancement pass

Re-verified against current source (no runtime):

- Re-derived directly: `postLedgerEntry`'s closed guard and balance validation (`ledger.ts:154-181`); `closePeriod` sealing and retained-earnings posting (`ledger.ts:502-549`); `close_period` storing `{ ...ledger, closed: false }` (`finance-tax.ts:419-432`); the `period_closed:${yearIndex}` marker (`finance-tax.ts:410-417`) and its program-application consumers (`finance.ts:1089-1094`); the helper-only unit test (`tests/unit/engine/ledger.test.ts:57-66`); `get_balance_sheet`/`get_credit_status` not surfacing closed status (`finance-tax.ts:459-473`, `finance.ts:1078-1119`).
- Newly checked for the fix assessment: no source path reopens a closed ledger - `closed` is only set true (`ledger.ts:529,547`) and the only `closed: false` is the buggy tool (`finance-tax.ts:424`), so the fix needs a reopen path.
- Could not re-verify: a live post-close tool invocation or a 365-day run - no dispatcher probe, provider or lat CLI was authorized. Runtime not re-probed.
- Queries used: `grep closePeriod\(|closed: false|closed = false|ledger\.closed`; `grep period_closed|closedAtTick|closedPeriods`; targeted reads of `tools/registry/finance-tax.ts:380-499`, `engine/ledger.ts:140-179,490-549`, `tools/registry/finance.ts:1050-1119`, `tests/unit/engine/ledger.test.ts:30-79`.

Evidence summary: confirmed 3 (FB12-H1 High, FB12-M1 Medium, FB12-L1 Low), corrected 0, invalidated 0, new 0. All source-verified or committed-artifact; no runtime evidence was produced.
