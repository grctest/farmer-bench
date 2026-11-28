# Stage 6 — Balance computation

## Contract

`accountBalanceCents` is the authoritative ledger sum for the equality check.

## Implementation and live-caller chain

`engine/ledger.ts#accountBalanceCents` sums debit/credit lines for an account; `invariants.ts:1003` uses it for `cash`. It is used across all settlement handlers (effects, finance, wildlife, postharvest, etc.).

## Evidence

- **source-verified:** definition plus representative callers.

## Verdict

**Works.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
