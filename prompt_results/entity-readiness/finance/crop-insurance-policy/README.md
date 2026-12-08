# Crop insurance policy — FarmBench entity audit

**Entity:** `crop insurance policy` (Crop insurance, a per-crop policy with notice and claim deadlines).
**Overall verdict:** **Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional)
**Enhancement pass:** re-verified against current source (runtime not re-probed; seed 42, current ruleset, "standard diversified farm", 365 days). Counts: **5 confirmed / 0 corrected / 0 invalidated / 1 new**. The new Medium finding (NEW-01) records that the policy's insured field list is ignored by the indemnity and fraud computations. No verdict change.
**Technical support:** Partially functional — enrollment, premium billing, year-end indemnity, prevented planting, fraud audit, claim readiness/appeal and dedupe markers are live. The planted-acre basis and covenant activity test have defects (see findings).
**Economic result:** **Not evidenced.** No fixed-seed run was executed; no profitability claim is made.
**Runtime:** not re-probed.

## Fixed evidence setup
- Seed **42**, current ruleset, opening scenario **"standard diversified farm"**, horizon **365 days**.
- Claims are **source-verified** unless labelled otherwise. No tests, check chain, provider, lat CLI or harness were run.

## Files
- [stage-1-3-terms-opening-pricing.md](stage-1-3-terms-opening-pricing.md)
- [stage-4-6-nightly-gates-standing.md](stage-4-6-nightly-gates-standing.md)
- [stage-7-9-observation-failure-repeatability.md](stage-7-9-observation-failure-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Shape (source-verified)
- Enrollment: `enroll_insurance` (`tools/registry/insurance.ts:116`) → `createInsurancePolicy` (`engine/insurance-engine.ts:166`) with calibrated `RMA_CROP_PROFILES` and `RMA_INSURANCE_DEADLINES` (`calibrated-finance.ts:216-221`).
- Night billing/settlement: `insuranceBillingNight` and `insuranceSettlementNight` (`engine/finance/insurance-night.ts:56,131`).
- Indemnity: `indemnityCentsFromPolicy` (`insurance-engine.ts:264`), prevented planting: `preventedPlantingCents`/`settleDuePreventedPlanting` (`insurance-engine.ts:295,447`).
