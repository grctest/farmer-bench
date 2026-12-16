# Stage 5 — Cross-instrument gates (forward contract)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lien sale guard | `src/farmbench/engine/lender.ts#lienSaleGuard` used by `marketing-contracts.ts` delivery (`lienBlockedQuantity`) and 17 outlets overall | Pass |
| Covenants | `#checkLenderCovenants` from day 306 | Pass |
| Collateral sale consent | Pledged lots blocked at delivery; notice names `pay_off_lien` when quantity was blocked | Pass |
| Contamination downgrade | Failed lots fall back through `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` | Pass |

Trace: `lienSaleGuard`, `checkLenderCovenants`, `contaminationDowngrade`. No finding.
