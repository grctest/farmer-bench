# Stage 3 - Premium split

Question: do `insurancePremium` and `insuranceSubsidyCents` split the unsubsidised share
from published rates?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Published rates | `INSURANCE_RATES` (coverage 0.5-0.85, gross 0.04-0.105, subsidy 0.67-0.38) | `src/farmbench/engine/insurance.ts:9` | source-verified |
| `insurancePremium` | public engine export only | computes liability x gross rate, farmer share x (1 - subsidy) | `src/farmbench/engine/insurance.ts:22`; `src/farmbench/public/engine.ts:568` | source-verified |
| `insuranceSubsidyCents` | Night billing | `gross x (1 - subsidyPct)`, rejects bad cents/subsidy | `src/farmbench/engine/insurance-engine.ts:358` | source-verified |
| Enrollment premium | `enroll_insurance` | `rmaInsurancePremiumCents(crop, coverage, acres)` from `RMA_CROP_PROFILES` | `src/farmbench/tools/registry/insurance.ts:308` | source-verified |
| Billing | `insuranceBillingNight` | farmer-paid share only posts; federal share never touches cash | `src/farmbench/engine/finance/insurance-night.ts:75` | source-verified |

## What works

- The split at settlement is sound and single-sourced: the Night pass posts only the farmer-paid
  share and stamps `premiumBilledYearIndex` so a retry cannot bill twice
  (`insurance-night.ts:67-125`).
- `insuranceSubsidyCents` is the live authority and validates its inputs.

## What is broken or missing

- **`insurancePremium` has no internal caller.** It is exported through the public engine
  surface but enrollment uses the calibrated per-acre premium and billing uses
  `insuranceSubsidyCents`. It is a published calculator, not the live price.
- The enrollment `subsidyPct` is the literal `0.48`, not the `INSURANCE_RATES` value for the
  coverage level, so the subsidy split reported at enrollment can disagree with the ladder.

## Fixes

- Either route enrollment through `insurancePremium(coverage, aph, price, acres)` or delete the
  helper and its docs; keep one premium authority.
- Replace `subsidyPct: 0.48` with the coverage-level rate (`INSURANCE_RATES.find(...).subsidy`).
