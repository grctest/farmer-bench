# Stage 7 — Profit (preventive herd-health farmer)

**Stage verdict: Not verifiable.** Prevention mechanics are source-verified as live. Programme-versus-gap economics are not: no runtime probe and no health-specific counterfactual lane.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Question | Evidence source | Evidence class | Result |
|---|---|---|---|
| Do diagnostics/vet tasks charge cash? | `HERD_TASKS.costCents`, `runHealthDiagnostic:249`, `postLedgerEntry` | source-verified | Yes |
| Does coverage reduce disease risk? | `healthCoverageRiskFactor` at `livestock-disease.ts:201` | source-verified | Yes |
| Does cold chain change efficacy? | `vaccineEfficacy` `vaccine-efficacy.ts:6` | source-verified | Yes |
| Is there a health counterfactual? | `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1589`) | source-verified | No |
| Is seed 1 profitable? | committed reference checker | committed-artifact / historical | Seed 1 unprofitable generically; not health-specific |

## Complete trace

`scoreFarmRun` (`src/farmbench/engine/scoring.ts:968`) reads herd health and value through NAV buckets, so disease/quarantine outcomes can move terminal value. No complete-programme versus deliberate-gap control was run, and no published lane prices a health-programme mechanic, so avoided disease loss minus programme spend cannot be asserted.

## Findings raised in this stage

- **PHH-12 (High, design):** missing health counterfactual; see findings-and-fixes.md.
