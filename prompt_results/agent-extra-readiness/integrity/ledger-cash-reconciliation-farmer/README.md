# Ledger-cash reconciliation farmer

Audit of FarmBench under one lens: `ledger` cash always equals
`finance.cashCents` after any posting. Evidence setup: seed 42, current ruleset,
opening scenario "standard diversified farm", horizon 365 days. Runtime status:
**not re-probed** (no dispatcher probe was authorized); findings are
source-verified.

## Overall verdict

**Fully functional for the cash-equality lens.** Original verdict -> enhanced
verdict: **unchanged** (Fully functional). Every posting path posts a
balanced double-entry pair, every handler that posts derives
`finance.cashCents` from `accountBalanceCents(ledger, 'cash')`, and the invariant
hub asserts equality at every tool commit and Night close. Three Low gaps remain
in the surrounding reconciliation (receivables are not tied to deferred-pay
contracts, the posting primitive itself does not assert the cash mirror, and
the operating-line/accrued-interest balances are not tied to
`finance.debtCents`).

Technical result: cash equality is live, enforced and fail-fast. Economic
result: not assessed at runtime; no source evidence that reconciliation blocks a
profitable year.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |

See `findings-and-fixes.md`.

## Enhancement pass

Re-verified against current source (2026-12-07). Counts: confirmed 2,
corrected 0, invalidated 0, new 1 (NEW-01). Both original findings still hold at
their cited symbols; the receivables fix was improved to cover every receivable
writer, and one new Low covers the unreconciled operating-line debt counter.
Runtime not re-probed.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Spot cash posting](stage-2-spot-cash-posting.md)
3. [Receivable posting](stage-3-receivable-posting.md)
4. [Deferred pay and term loans](stage-4-deferred-pay-term-loans.md)
5. [Night reconciliation](stage-5-night-reconciliation.md)
6. [Balance computation](stage-6-balance-computation.md)
7. [Hub assertion](stage-7-hub-assertion.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

## Primary sources

- `lat.md/finance.md#Ledger`, `lat.md/finance-night.md`,
  `lat.md/invariants.md#Invariant hub`, `lat.md/validity.md`.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `#accountBalanceCents`, `#assertLedgerBalanced`.
- `src/farmbench/engine/state/invariants.ts#assertLedger` (`1129-1167`),
  `#assertSummaryInvariants` (`205-236`).
- `src/farmbench/engine/markets.ts:861-964`,
  `src/farmbench/engine/marketing-contracts.ts:1233-1432`,
  `src/farmbench/engine/finance/transfers-night.ts:256`.

## What was not done

No `bun test`, no check chain, no model provider, no lat CLI, no dispatcher
probe.
