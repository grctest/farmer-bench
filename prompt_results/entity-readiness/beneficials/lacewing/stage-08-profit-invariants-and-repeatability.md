# Stage 8 — Profit, invariants and repeatability (`lacewing`)

**Verdict: Not verifiable at runtime (technical support partially functional).** No paired fixed-seed 365-day run was executed; source arithmetic shows the charge and the quality seam but cannot establish entity profitability.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Charge | `beneficials.ts:157-160` | source-verified | `88,000¢` on opening 40-acre field (per-acre × 40) |
| Quality effect | `agronomy.ts:1166-1170`, `beneficials.ts:345-368` | source-verified | factor `0.700` reaches `fieldPestQuality` |
| Settlement once | `beneficials.ts:174-204` | source-verified | single balanced ledger entry; cash from `accountBalanceCents` |
| Invariants survive tick | `tick.ts#runTick` → `invariants.ts#assertStateInvariants` | source-verified | validation runs after systems each tick |
| NAV/scoring | `scoring.ts` | source-verified | cash/receivables from ledger; releases are not themselves NAV assets |
| Second season | `beneficials.ts:78-87,137-143` | source-verified | winter-kill + active-only cap unblock the next year; no run executed |

## Complete trace

Cost → ledger (`crop_protection` debit / `cash` credit) → cash → settlement quality via `fieldPestQuality` → sale price → finance night → NAV. A second cycle is structurally permitted (active-only cap, no year carryover). Technical support and economics reported separately: **technical = partially functional; economics = not verifiable**. No runtime-probed evidence in this pack.
