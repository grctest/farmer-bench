# Stage 6 - Pricing and reputation

Verdict: **Partially functional.** Caller-supplied rates and prices are ignored, but the state-derived actual yield is averaged over uninsured acres, which inflates the indemnity.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| APH from past harvests, not caller input | `insurance-engine.ts#harvestYieldsBefore:482-504`, `#aphYieldFromHistory:436-474`; `registry/insurance.ts:364-374` | source-verified |
| Caller aph/price/rate/subsidy ignored and echoed | `registry/insurance.ts:344-349`, `:411` | source-verified |
| Premium from the published RMA rate table and subsidy authority | `registry/insurance.ts:318-323`, `:390-394`; `INSURANCE_RATES` in `insurance.ts` | source-verified |
| Indemnity from policy terms and observed yield | `indemnityCentsFromPolicy:383-411` | source-verified |
| Actual yield averages all planted acres of the crop | `indemnityCentsFromPolicy:390-399`; duplicated in `insurance-night.ts:147-163` | source-verified |
| No standing band overrides an indemnity | no reputation/standing read in the indemnity path | source-verified |
| Cent amounts are integers | `Math.round` throughout; policy fields are integer cents | source-verified |
| Buyer/asset standing does not price the policy | non-crop rate derives from the asset class, not a reputation band (`nonCropRateForAsset`) | source-verified |

## Trace

Premium: policy terms -> `rmaProducerPremiumCentsPerAcre` -> `insuranceSubsidyCents` -> Night billing. Indemnity: harvest log + stands -> average yield -> `indemnityCents(aph * coverage, actual, price, insuredAcres)` -> settlement.

## Notes

- INS-01 is the pricing defect: the shortfall is measured on a diluted average and multiplied by insured acres.
- The guarantee discount for the lender is a separate relationship (`lender.ts#guaranteePricingCents`), not part of this adjuster.
