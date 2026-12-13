# Stage 6 - Pricing and reputation

Verdict: **Partially functional.** Fee and fine are rule constants and caller economics are ignored, but the fine posting is conditional on cash.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fee is a rule constant (1,500c) | `RESIDUE_TEST_FEE_CENTS:188` | source-verified |
| Fine is a rule constant (30,000c) | `RESIDUE_TEST_FINE_CENTS:180` | source-verified |
| Caller fee/fine/result args are ignored | `FORBIDDEN_RESULT_ARGS:24-35`; `ignoredArgs` echoed | source-verified |
| Fine only posts if cash >= fine | `:180-201` (LAB-02) | source-verified |
| Fine is once-keyed per product/lot/year when posted | `fineKey:172`, `residueFinePosted:220-223` | source-verified |
| Standing cannot override a positive screen | no reputation read in the gate or the lab tool | source-verified |
| Cent amounts are integers | `Math.round`/safe-integer checks (`:169-171`) | source-verified |
| No path pays a sale that should be blocked | `lotConsumptionBlock` refuses | source-verified |

## Trace

Test -> outcome -> fee post -> violation -> conditional fine -> marker (only when posted).

## Notes

- LAB-02 is the pricing defect: the most expensive consequence is optional.
