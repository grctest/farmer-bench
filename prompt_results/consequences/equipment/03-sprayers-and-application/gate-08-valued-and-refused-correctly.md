# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action | every crop outlet (`sell_spot`, `settle_elevator`, direct, donation, collateral, feed diversion, insurance) |
| Engine | `sprayer-hygiene.ts#sprayResidueRefusal` (share > 0.1 or uncleaned changeover) -> `RESIDUE_REFUSAL`; `food-safety.ts#lotGradeHoldQuarantineBlock`; `market-sale-paths.ts#refusedSaleDisposal` (zero payable + integer disposal). |
| Caller labels | `SPRAY_RESIDUE_OVERRIDE_KEYS` ignored and echoed. |
| Buyer refusal | same code at every outlet. |
| Ledger/NAV | refused lot pays zero; disposal posts once. |
| Exact source symbol | `sprayer-hygiene.ts#sprayResidueRefusal` |
| Evidence class | source-verified |

**Verdict: PASS.** No weaker outlet was found that observes different residue
truth.
