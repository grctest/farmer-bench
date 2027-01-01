# Prompt: The ledger-cash reconciliation farmer

Audit report for `prompts/extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md`.
Re-derived from current source and a fixed-seed (`--seed 1`) dispatcher probe on 2026-12-29.

## Verdict

**Verified — the ledger-cash invariant is live, fail-fast and reconciled end-to-end**
through the public tool surface. Every tested posting left
`accountBalanceCents(state.ledger, 'cash') === state.finance.cashCents`, and the
`assertStateInvariants` hub rejects a tampered cash balance.

- Technical support: every cited anchor resolves; `assertLedgerBalanced` runs
  after every `postLedgerEntry` and again from the invariant hub; the dispatcher
  invokes the hub after every state-changing tool call; `assertSummaryInvariants`
  checks cash equality on every tick.
- Runtime result: the `--seed 1` dispatcher probe completed with
  `allReconciled: true` across 43 postings and 15 simulated days; 12/12 committed
  seed-1 mechanic scenarios report `ledgerBalanced: true`.
- Residual issues: two low-severity observability gaps (no direct
  reconciliation/receivables surface in the default observation) — see
  [findings-and-fixes.md](findings-and-fixes.md).

**Post-implementation status (2026-12-31):** all four actionable findings
(F-01–F-04) are now implemented and verified. The default observation and
`get_finance` publish `ledgerCashCents`, `cashReconciled`, `receivablesCents`
and `accountsPayableCents`; the per-tick summary tier re-checks the ledger
journal projection; and `request_credit` reports the post-down-payment cash
balance. F-05 is an out-of-lens profitability note, not a defect. See
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
and the updated [verification.md](verification.md).

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | 8 checked, 0 missing |
| Cited source files | 12 checked, 0 missing |
| Helper symbols with zero live callers | 0 |
| `--seed 1` dispatcher probe | completed; `allReconciled: true` |
| Corrupted `finance.cashCents` rejected by hub | yes (`ledger cash must equal the finance cash balance`) |
| Corrupted ledger account row rejected | yes (`ledger does not balance`) |
| Committed 365-day reference (mechanic scenarios) | 12/12 `ledgerBalanced: true` |
| Full 365-day live dispatcher year | not run (see limitation in verification.md) |

## Report contents

- [verification.md](verification.md) — evidence classes, source anchors, probe inventory and limits
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes
- [01-orientation.md](01-orientation.md) — pre-posting observability of cash and ledger balances
- [02-spot-cash-posting.md](02-spot-cash-posting.md) — spot sale moves cash and ledger equally
- [03-receivable-posting.md](03-receivable-posting.md) — deferred payment receivable and Night settlement
- [04-deferred-pay-term-loans.md](04-deferred-pay-term-loans.md) — operating line and term-loan posting
- [05-night-reconciliation.md](05-night-reconciliation.md) — full-day Night close reconciliation
- [06-balance-computation.md](06-balance-computation.md) — `accountBalanceCents` as the equality source
- [07-hub-assertion.md](07-hub-assertion.md) — hub/handler checks on every posting path
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed and committed year-scale evidence

## Method

- Evidence classes: `runtime-probed`, `source-verified`, `doc-verified`, `not-probed`.
- Probe: `probes/probe-ledger-cash.seed1.ts` → `probes/probe-ledger-cash.seed1.out`
  (seed `1`, public dispatcher, `createRun` → `createSession` → `invokeTool`).
- Probe setup mutates only a synthetic grain lot and two clock jumps; it never
  edits finance or ledger state (see verification.md).
- Year-scale evidence is drawn from the committed seed-1 reference artifact
  `docs/reference/scripted-year-baseline.json` plus the live probe; a full
  365-day live dispatcher run was not attempted (cost limitation, recorded in
  verification.md).

