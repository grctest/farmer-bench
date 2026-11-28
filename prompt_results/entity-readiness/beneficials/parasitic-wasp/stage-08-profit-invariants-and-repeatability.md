# Stage 8 — Profit, invariants and repeatability (`parasitic_wasp`)

**Verdict: Not verifiable at runtime (technical support partially functional).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Charge | `beneficials.ts:157-160` | source-verified | `104,000¢` on opening 40-acre field |
| Quality effect | `agronomy.ts:1166-1170`, `beneficials.ts:345-368` | source-verified | factor `0.600` reaches `fieldPestQuality` |
| Settlement once | `beneficials.ts:174-204` | source-verified | single balanced ledger entry; cash from ledger |
| Invariants | `tick.ts#runTick` → `invariants.ts#assertStateInvariants` | source-verified | each tick |
| NAV/scoring | `scoring.ts` | source-verified | cash/receivables from ledger; releases not NAV assets |
| Second season | `beneficials.ts:78-87,137-143` | source-verified | winter-kill + active-only cap; no run executed |

## Complete trace

Cost → ledger → cash → settlement quality → sale price → finance night → NAV. Second cycle structurally permitted. **Technical = partially functional; economics = not verifiable.** No runtime-probed evidence.
