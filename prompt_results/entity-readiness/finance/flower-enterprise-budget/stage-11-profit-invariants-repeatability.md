# Stage 11 — Profit, invariants and repeatability

Reconcile a fixed-seed flower year and a second season; report technical and economic results separately. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Ledger/NAV | postLedgerEntry, computeNav, assertStateInvariants | source-verified | live |
| Cut state | flower-contract.ts persists cut counter/windows | source-verified | persistent |
| Margin | no integrated budget or observation view | source-verified | FBE-02/FBE-03 |
| Runtime | no fixed-seed run | not re-probed | unestablished |

## End-to-end trace

- **Exposed**: n/a
- **Reachable**: n/a
- **Executed**: source trace only
- **Effective**: no integrated result
- **Observable**: gap (FBE-03)
- **Settled / durable**: generic ledger/NAV durable
- **Repeatable**: **not verifiable**; technical partial, economics unestablished

## Verdict

Not verifiable at runtime; budget not functional. Finding: FBE-02, FBE-03 (open).
