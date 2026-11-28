# Stage 09 — Profit, invariants and repeatability

Reconcile a fixed-seed year and second year; separate technical support from economics. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Ledger/NAV | postLedgerEntry; scoring.ts computeNav | source-verified | live |
| Invariants | assertStateInvariants | source-verified | enforced |
| Runtime | no fixed-seed run | not re-probed | unestablished |

## End-to-end trace

- **Exposed**: n/a
- **Reachable**: n/a
- **Executed**: source trace only
- **Effective**: no runtime confirmation
- **Observable**: collateral fields present
- **Settled / durable**: source-verified only
- **Repeatable**: **not verifiable**; technical partial, economics unestablished

## Verdict

Not verifiable at runtime. Finding: open findings above.
