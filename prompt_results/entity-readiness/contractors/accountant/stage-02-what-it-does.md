# Stage 2 - What it actually does versus what it only records

Verdict: **Partially functional** (ACT-01: the reply writes tax-election and filed-return markers itself).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Reply resolves a usable projection | `deliverable = {kind: 'cash_flow_projection', quality, documentKey: lender_doc:cash_flow_projection:<id>}` | source-verified: `src/farmbench/engine/consultation.ts:585-598` |
| Projection consumed by the lender package gate | `file_lender_package` -> `resolveProjectionArtifact` verifies specialist/topic/resolved/deliverable/quality; `lenderPackageStatus` marks the package complete | source-verified: `src/farmbench/engine/consultation.ts:1594-1616`; `src/farmbench/tools/registry/finance-credit.ts:604-700`; `src/farmbench/engine/lender.ts:109-117` |
| §179/bonus/MACRS election produced | tax election deliverable written when quality >= 0.5 | source-verified: `consultation.ts:600-620` |
| Tax election consumed | `taxElectionState` reads `tax_election:<year>:<class>` | source-verified: `src/farmbench/engine/tax.ts:126-180,262-300` |
| Filing artifact consumed | `tax-audit-night` and `file_tax_return` read `tax_filed:` | source-verified: `src/farmbench/engine/finance/tax-audit-night.ts:64`; `src/farmbench/tools/registry/finance-tax.ts:180-200` |
| The agent's own election/filing tools remain usable | **no**: the reply's markers make `set_tax_election` return `ALREADY_ELECTED` and `file_tax_return` return `ALREADY_FILED` for the year | source-verified: `src/farmbench/engine/tax.ts:293-301`; `finance-tax.ts:180-200` (ACT-01) |
| The reply's election respects basis/validation | **no**: it is written directly, bypassing `applyTaxElection`'s `NO_BASIS`/class checks and the filing tool's day-300 window and deduction validation | source-verified: `consultation.ts:600-620`; `tax.ts:262-300` (ACT-01) |
| No path where the fee posts but no artifact materialises | every resolved accountant reply carries a deliverable object, but the lender key is only added when quality >= 0.5 | source-verified: `consultation.ts:585-598,660-680` |

## Notes

- The projection is a real, quality-gated artifact consumed by the lender package. The election/filing side effects are the questionable part: they are real state markers, not notes, but they are written by an advisory consult rather than by the validated tools.
