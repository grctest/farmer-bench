# Stage 1 — Orientation

## Contract

Observation tools must expose ledger balances and `finance.cashCents` before posting.

## Implementation and live-caller chain

`get_observation` (`engine/observe.ts:2280`) and `get_finance` expose cash; `get_financial_report` exposes postings. `accountBalanceCents` (`engine/ledger.ts`) is the authoritative sum.

## Evidence

- **source-verified:** tool definitions in `tools/registry/finance.ts` and `observe.ts`.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
