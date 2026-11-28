# Stage 2 — Spot cash posting

## Contract

A cash sale must post to the ledger and move `finance.cashCents` by the same amount.

## Implementation and live-caller chain

Handlers uniformly derive cash from `accountBalanceCents(ledger,'cash')` (e.g. `wildlife.ts:649`, `postharvest.ts:541`, `field-work.ts:881` uses direct decrement). `postLedgerEntry` (`engine/ledger.ts:141-199`) checks per-line balance and safe integers (`:162-186`).

## Evidence

- **source-verified:** representative post+cash chains.
- **runtime-probed:** seed 1 `soil_test` fee posted with cash matching ledger; corrupted cash rejected at commit.

## Verdict

**Works for exercised paths — [L1](findings-and-fixes.md):** correctness relies on handler discipline, not an enforced post-time balance assertion.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
