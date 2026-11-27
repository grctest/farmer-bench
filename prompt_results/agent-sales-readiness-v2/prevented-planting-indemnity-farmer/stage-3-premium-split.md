# Stage 3 — Premium split

**Question:** Do `insurancePremium` and `insuranceSubsidyCents` split the unsubsidised share from published rates?

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Status |
|---|---|---|---|
| Published premium table exists | `src/farmbench/engine/insurance.ts#INSURANCE_RATES` (line 9) | source-verified | Pass |
| `insurancePremium` derives from the rate table | `engine/insurance.ts#insurancePremium` (line 22) | source-verified | Pass |
| Catalog RMA premium per acre is authoritative at enrollment | `registry/insurance.ts` line 222 `premiumCents: rmaInsurancePremiumCents(crop, coverage, insuredAcres)`; `engine/insurance-engine.ts#rmaInsurancePremiumCents` lines 207–216 | source-verified | Pass |
| Producer-paid share folds the federal share | `engine/insurance-engine.ts#insuranceSubsidyCents` lines 302–313 (`gross * (1 - subsidyPct)`) | source-verified | Pass |
| Subsidy split has live Night callers | `engine/finance/insurance-night.ts` line 72 and `engine/finance/obligations-night.ts` line 154 call `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)` | source-verified | Pass |
| Subsidy percentage is caller-influenced | `registry/insurance.ts` lines 187–192 ignore caller `subsidyPct`; line 220 hardcodes `0.48` | source-verified | Pass |

## Trace

- **Tool/action:** `buy_insurance` computes `premiumCents` from `rmaProducerPremiumCentsPerAcre` (`engine/calibrated-finance.ts:228`), not from the caller.
- **Handler:** `createInsurancePolicy` stores `premiumCents` and `subsidyPct` on the policy.
- **Engine mutation:** Night `insurance-night.ts` / `obligations-night.ts` derive the producer share via `insuranceSubsidyCents` and post/due the premium.
- **Persisted state:** `InsurancePolicy.premiumCents`, `.subsidyPct`; ledger postings.
- **Observation:** `get_insurance_status` publishes `totalPremiumCents` and `policy.subsidyPct`.
- **Settlement:** Night finance composer (`engine/finance-system.ts:143` calls `settlementSweepsNight`).

## What works

The unsubsidised share is engine-derived from published rates, and the federal share is applied by a validating helper that rejects negative money, non-safe-integer cents, and a subsidy outside `[0,1]`. A caller cannot quote a lower premium or a larger subsidy.

## What is broken or missing

Two legacy authorities coexist: `engine/insurance.ts#INSURANCE_RATES`/`insurancePremium` and `engine/calibrated-finance.ts#rmaProducerPremiumCentsPerAcre`/`rmaInsurancePremiumCents`. The enrollment tool uses the RMA path; the older table is reachable from the public engine barrel but has no live tool caller. The hardcoded `0.48` subsidy is not published in a catalog row, so an agent cannot discover or audit it except by reading `get_insurance_status` after enrollment.

## Fix

Single-source the premium: have `insurancePremium` delegate to `rmaInsurancePremiumCents` (or remove the legacy table from the public barrel), move `0.48` into `RMA_CROP_PROFILES`/a subsidy catalog row and read it at enrollment, and echo the row id in `get_insurance_status` so the split is traceable.

## Regression scenarios

- **Positive:** enrolling 100 corn acres at coverage 80 produces the catalog premium and a 52% producer share; Night debits exactly that share once.
- **Negative:** a caller passing `premiumRate: 0.01` and `subsidyPct: 0.95` sees both keys in `ignoredArgs` and the same premium/subsidy as the no-arg call.
