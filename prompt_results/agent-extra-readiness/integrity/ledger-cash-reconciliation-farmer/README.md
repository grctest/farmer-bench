# Ledger-cash reconciliation farmer — audit deliverables

**Lens:** ledger cash always equals `finance.cashCents` after any posting.

**Overall verdict:** **IMPROVED, NOT COMPLETE** — the tool-commit equality check is fixed and runtime-probed; postings are reconciled by handler discipline rather than an enforced per-posting assertion, and receivables are outside the hub.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Orientation](01-orientation.md) |
| 2 | [Spot cash posting](02-spot-cash-posting.md) |
| 3 | [Receivable posting](03-receivable-posting.md) |
| 4 | [Deferred pay and term loans](04-deferred-pay-and-term-loans.md) |
| 5 | [Night reconciliation](05-night-reconciliation.md) |
| 6 | [Balance computation](06-balance-computation.md) |
| 7 | [Hub assertion](07-hub-assertion.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| L1 | Medium | `postLedgerEntry` never calls `assertLedgerBalanced` |
| L2 | Medium | Receivables not reconciled with deferred-pay contracts |
| L3 | Low | Hub check skipped when state identity is unchanged |

## Now-fixed (were open in the prior audit)

- **Stale F1 (tool commits bypass cash equality) — fixed:** `dispatcher.ts:1511-1527` rejects invariant-violating state at tool commit; runtime-probed with a 1-cent mismatch → `INVARIANT_VIOLATION`.
- **Pass — balance computation:** `accountBalanceCents` is the authoritative ledger sum and `assertLedger:1001-1005` compares it to `finance.cashCents`.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
