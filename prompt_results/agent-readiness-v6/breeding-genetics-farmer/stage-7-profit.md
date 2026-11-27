# Stage 7 — Profit (breeding and genetics farmer)

**Stage verdict: Not verifiable.** Mating, gestation and transfer mechanics are source-verified as live. Genetic-gain economics within 365 days are not measured by scoring and were not runtime-probed.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Does genetics affect a sale price? | `geneticsBookValueAdjustment` consumers at `registry-livestock-depth.ts:148,300` | source-verified | Yes, auction/cull book value |
| Does scoring read EPDs/inbreeding? | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | No |
| Do protocol/AI/transfer costs post? | `advanced-reproduction.ts` ledger postings | source-verified | Yes |
| Is there a genetics counterfactual? | `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1589`) | source-verified | No |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically; not genetics-specific |

## Complete trace

Cash effects from protocol/AI/transfer fees and cull proceeds settle through `postLedgerEntry` (`src/farmbench/engine/ledger.ts:141`). Genetic premium reaches realized cash through the auction/cull book value path, so the seam is not advisory-only; however `scoreFarmRun` has no genetics bucket, and a one-year horizon cannot express multi-year genetic gain as a dedicated asset. No careful-vs-control run was executed, so the persona margin cannot be asserted.

## Findings raised in this stage

- **BG-14 (High, design):** no dedicated genetics NAV bucket and no counterfactual lane.
