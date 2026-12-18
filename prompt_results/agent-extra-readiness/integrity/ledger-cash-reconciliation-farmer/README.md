# Ledger-cash reconciliation farmer — agent-readiness audit

Lens: **ledger cash always equals `finance.cashCents` after any posting**. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface, selling grain, paying suppliers, drawing term loans and letting receivables age, checking the ledger against finance cash after every posting.

**Verdict: ENFORCED, WITH ONE HIGH DEFECT.** The equality is a real, non-advisory invariant: `postLedgerEntry` refuses unbalanced postings, `assertSummaryInvariants` checks cash equality after every phase tick, and the full invariant hub checks it after every mutating tool call, at every Night close, at run creation/restore and on every persisted snapshot read. No path was found that can *commit* a cash/ledger mismatch. However, the mirror is maintained by hand at hundreds of call sites, and one live tick path (swine manure handling) posts cash without mirroring it, so a swine run dies on its first Night tick. Two published ledger helpers are dead, and the `debtCents` counter is not ledger-reconciled even though it gates borrowing.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Cash is observable; ledger cash is only reachable through `get_balance_sheet`. |
| 2 | Spot cash posting | [02-spot-cash-posting.md](02-spot-cash-posting.md) | `sell_spot`/`settle_elevator` post and mirror cash from one ledger. |
| 3 | Receivable posting | [03-receivable-posting.md](03-receivable-posting.md) | Receivables leave cash alone and settle at Night; no receivable-to-ledger invariant. |
| 4 | Deferred pay and term loans | [04-deferred-pay-term-loans.md](04-deferred-pay-term-loans.md) | Term loans reconcile; `debtCents` does not. |
| 5 | Night reconciliation | [05-night-reconciliation.md](05-night-reconciliation.md) | Every Night pass mirrors cash; the hub runs after the whole tick. |
| 6 | Balance computation | [06-balance-computation.md](06-balance-computation.md) | `accountBalanceCents` is the normal-direction sum; the journal projection is checked only in the full hub. |
| 7 | Hub assertion | [07-hub-assertion.md](07-hub-assertion.md) | Full hub per tool call, summary tier per tick, full hub at Night. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Structurally enforced all year; no committed reconciliation trace; swine is a counterexample. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked findings and exact fixes.

## Findings at a glance

- **High (1):** swine manure-handling Night posting leaves `finance.cashCents` stale; the next tick fails the cash invariant.
- **Medium (2):** `applyResumeCancel` posts cash without mirroring it (latent); `finance.debtCents` has no ledger authority.
- **Low (7):** two dead ledger helpers, a summary-tier trust gap, an orientation gap, dead effect variants, and two idempotency edge cases.

## Method and evidence labels

- **source-verified** = read in this checkout.
- **static-chain** = traced from a public tool or tick entry point to the settlement/assertion through live callers.
- **committed-artifact** = a checked-in test or reference document.
- **runtime-probed** = executed here. Per the operator brief, no tests, benchmarks or season simulations were run and no `--seed 1` probe was executed; every finding stands on source evidence or a static caller chain.
- Reading scope: root `README.md` plus the non-test `lat.md` documents. No `plans/`, `deferred/` or `lat.md/tests` docs were read.

## Limits

- The full-year behaviour is proved structurally, not measured: a completed 365-day attempt necessarily passed the cash check at all 1,460 tick boundaries, but no run was executed for this audit and no committed artifact records a full-year cash-vs-ledger trace.
- The swine defect is the one place where the structural argument fails for an otherwise legal farm.
