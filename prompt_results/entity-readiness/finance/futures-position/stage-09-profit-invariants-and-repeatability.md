# Stage 09 — Profit, invariants and repeatability

Reconcile a fixed-seed year and second year; report technical support and economics separately. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Ledger | ledger.ts `postLedgerEntry` balanced | source-verified | live |
| NAV | scoring.ts:591,623 includes margin/cash | source-verified | live |
| Invariants | state/invariants.ts `assertStateInvariants` | source-verified | enforced |
| Runtime | no fixed-seed run | not re-probed | unestablished |

## End-to-end trace

- **Exposed**: n/a
- **Reachable**: n/a
- **Executed**: source trace only
- **Effective**: no runtime confirmation
- **Observable**: state fields present
- **Settled / durable**: source-verified only
- **Repeatable**: **not verifiable**; technical support partial, economics unestablished

## Verdict

Not verifiable at runtime. Finding: open findings above.
