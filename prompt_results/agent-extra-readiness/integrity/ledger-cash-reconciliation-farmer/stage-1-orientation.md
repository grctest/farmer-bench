# Stage 1 — Orientation

Do observation tools expose ledger balances and `finance.cashCents` before any
posting?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Finance read tools return cash | Yes | `tools/registry/finance.ts:668,928,1912,2004,2217,2296,2755` return `cashCents: accountBalanceCents(ledger, 'cash')` |
| Receivables visible | Yes | `tools/registry/observability.ts:1370` maps `receivables: nav.receivables` |
| Ledger-derived NAV | Yes | `scoring.ts:605,637` reads `accountBalanceCents(state, 'receivables')` etc. |
| Raw posting journal readable | Yes via ledger/report tools (`trialBalanceCents`, `cashFlowCents`) | `ledger.ts:424-496` |

## Per-stage trace

- **Tool/schema:** finance and observability read tools.
- **Registration/availability:** always available; read-only.
- **Handler:** reads `state.finance.cashCents` and `state.ledger`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** read-only; state was validated on load.
- **Observation/alert:** cash, receivables and NAV lines.
- **Ledger/NAV:** this stage is the ledger/NAV readout.
- **Source symbol:** `src/farmbench/engine/ledger.ts#accountBalanceCents`.
- **Evidence class:** source-verified.

## What works

Before posting, the agent can see cash, receivables and the trial balance; the
values come from the same `accountBalanceCents` used by the equality check.

## What is broken or missing

Nothing for this lens.

## How to fix

No fix required.
