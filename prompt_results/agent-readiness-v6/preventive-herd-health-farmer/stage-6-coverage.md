# Stage 6 — Coverage (preventive herd-health farmer)

**Stage verdict: Fully functional (technical).** Farm-wide and per-herd coverage helpers are consumed by the live disease-introduction path; quarantine and sale gates read disease/withdrawal truth, not programme coverage alone. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `programmeCoveragePct` | engine helper | `src/farmbench/engine/livestock-disease.ts:130` | per-herd coverage fallback | `advanceHerdDisease` :151 | — | source-verified |
| `healthCoverageRiskFactor` | engine helper | `src/farmbench/engine/livestock-health.ts:139` | consumed at `livestock-disease.ts:201` to scale disease introduction | Night disease pass | — | source-verified |
| `livestockSaleGate`, `checkLivestockSaleAllowed` | engine helpers | `livestock-sale-gate.ts:274`, `livestock-health.ts:92` | withdrawal/quarantine gate on every sale outlet | cash/receivable posting | refusal codes | source-verified |
| alternate vet/care routes | tools | `animalCare.ts`, `registry-livestock-husbandry.ts` | care ledger truth | Night health pass | `careStatus` | source-verified |

## Complete trace

`advanceHerdDisease` calls `vaccinationCoverageFor`/`programmeCoveragePct` and applies `healthCoverageRiskFactor(coveragePct)` (`:201`), so a fully covered herd has lower infection risk. Coverage is **not** treated as sale permission: `checkLivestockSaleAllowed` and `livestockSaleGate` enforce actual disease, quarantine and withdrawal state, so a covered-but-withdrawn animal cannot be sold. This preserves the all-outlet parity required by the prompt.

## Findings raised in this stage

- None.
