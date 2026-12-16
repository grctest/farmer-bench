# Ledger-cash reconciliation farmer — agent-readiness audit

Lens: ledger cash always equals `finance.cashCents` after any posting. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** `postLedgerEntry` refuses unbalanced postings, the cash-equality check runs in the cheap summary tier after every tick and in the full hub at every tool commit and persisted read, and receivables/term loans settle through the same ledger. No live path was found that can leave cash and ledger disagreeing at a commit boundary; the only gap is that equality is not (and cannot be) checked inside `postLedgerEntry` itself, so the guarantee is boundary-level.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation exposes cash; ledger rows via status/ledger reads. |
| 2 | Spot cash posting | [02-spot-cash-posting.md](02-spot-cash-posting.md) | Sale postings and `cashCents` move together from the ledger. |
| 3 | Receivable posting | [03-receivable-posting.md](03-receivable-posting.md) | Receivables post without touching cash, then settle. |
| 4 | Deferred pay and term loans | [04-deferred-pay-term-loans.md](04-deferred-pay-term-loans.md) | Debt posts through the ledger and stays reconciled. |
| 5 | Night reconciliation | [05-night-reconciliation.md](05-night-reconciliation.md) | Night close runs the full hub after all passes. |
| 6 | Balance computation | [06-balance-computation.md](06-balance-computation.md) | `accountBalanceCents` is the authoritative normal-direction sum. |
| 7 | Hub assertion | [07-hub-assertion.md](07-hub-assertion.md) | Summary tier every tick; full hub at commits/reads. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic; no committed reconciliation probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
