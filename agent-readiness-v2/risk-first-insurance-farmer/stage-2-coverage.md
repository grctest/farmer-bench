# Stage 2 — Coverage

Can the agent buy crop and non-crop cover with correct, calibrated terms, and are those terms enforced later?

## Intended behavior (design docs)

`lat.md/information-programs#Information, programs, and insurance#Insurance` says the tool surface binds insurance flows to state rather than caller assertions: `enroll_insurance` derives APH, price, premium, subsidy and RMA deadlines from `RMA_CROP_PROFILES`; non-crop policies are encoded/decoded with an 80% coinsurance requirement. `lat.md/enterprise-economics#Upkeep, insurance, and lending` adds yield-history guarantees and premium sharing. `lat.md/finance-night#Insurance and payroll` says premiums bill nightly and indemnity settles at year end.

## What works now

- **RF-3 FIXED — crop terms are catalog-derived.** `enroll_insurance` (`src/farmbench/tools/registry/insurance.ts:53-131`) resolves `RMA_CROP_PROFILES[crop]`, restricts coverage to `[65,75,80,85]`, and sets `aph: profile.aphBuPerAcre` (`:111`), `projectedPriceCents: profile.projectedPriceCentsPerBu` (`:112`), `premiumCents: rmaInsurancePremiumCents(...)` (`:115-119`) and `deadlines: RMA_INSURANCE_DEADLINES` (`:121`). Caller `aph`, `projectedPriceCents`, `premiumRate` and `subsidyPct` are collected into `ignoredArgs` (`:92-97`, `:127`). `RMA_INSURANCE_DEADLINES` takes the real 74/196/227 values (`src/farmbench/engine/insurance-engine.ts:14-18`). Seed-1 probe with caller `aph: 999, projectedPriceCents: 999999, premiumRate: 9` produced `aph: 205`, `projectedPriceCents: 462`, `premiumCents: 51400` and deadlines 74/196/227.
- Premium billing is real and safe: `insuranceBillingNight` posts the farmer-paid share via `insuranceSubsidyCents` and **skips non-positive premiums** (`src/farmbench/engine/finance/insurance-night.ts:19-77`, especially `:35-37`), closing a Tier-0 zero-premium crash.
- Non-crop enrollment/renewal/claim use a real encode/decode seam; `settleDueNonCropPremiums` posts the annual premium on the renewal day and records `NON_CROP_LAPSED` when overdue (`src/farmbench/engine/non-crop-insurance.ts:376-467`; `registry/insurance.ts:549-775`).
- **RF-4 FIXED (scoped) — non-crop required coverage is bound.** `enroll_non_crop_policy` derives `requiredCents = Math.round(sumInsuredCents * COINSURANCE_REQUIRED_PCT)` (`registry/insurance.ts:574`) and `get_non_crop_insurance` re-derives it when a legacy record has zero (`:498-501`). The v1 probe (`carried: 0, required: 0` pays full loss) no longer works: seed-1 probe enrolled `carriedCents: 0, requiredCents: 0` and got `requiredCents: 1600000`, so `claim_non_crop_loss` returned `CLAIM_DENIED` with a zero coinsurance payout.

## What is broken or missing now

1. **NEW RF-17 (Critical) — the non-crop loss amount is still caller-trusted.** `claim_non_crop_loss` (`registry/insurance.ts:648-775`) accepts `lossCents` from the caller and passes it to `claimPayoutCents` (`:696-702`). `coinsurancePayoutCents` returns `lossCents * min(1, carried/required)` with **no cap to `carriedCents` or `sumInsuredCents`** (`src/farmbench/engine/non-crop-insurance.ts:33-44`). Seed-1 probe: a policy with `sumInsuredCents: 100`, `carriedCents: 100`, `requiredCents: 80`, premium 5¢ (rate 0.05) claimed `lossCents: 50,000,000` and was **paid 50,000,000¢** with `OK`. The quote tool has the same issue (`registry/insurance.ts:477-547`). This is the one remaining arbitrary-mint surface.
2. **RF-5 (still-open) — RMA calendar rules are only partially wired.** The policy now carries the RMA deadline fields and they are observable (`observe.ts:1319-1341`), but `enroll_insurance` never checks the current day against `RMA_DEADLINES.salesClosingDay` (74), so a late enrollment still succeeds. `rmaFinalPlantingDay` (`calibrated-finance.ts:179-181`) and the Dec 10 cutoff in `rmaClaimTimeliness` (`:197-214`) have no callers anywhere in `src/` (verified by grep). A separate final-planting *yield-factor* void exists in `crop-completion.ts:400-407`, but it is not bound to the insurance policy.
3. **RF-14 (still-open) — two provisional disaster programmes are dead ends.** `livestock_indemnity` and `bee_disaster` still have `rateCentsPerAcre: 0` (`registry/programs.ts:22-34`, `:61-73`), so approval books no receivable and returns `paymentCents: 0, paymentPendingRates: true` (`:182-203`).
4. **Tension for the persona (not a bug):** coverage is only honored against actually planted acres. `insuranceSettlementNight` treats `insuredAcres > plantedAcres × 1.05` as fraud, fines 25% of premium and pays nothing (`insurance-night.ts:115-166`). The `enroll_insurance` description now states this explicitly (`registry/insurance.ts:60-61`), so it is disclosed rather than hidden.

## Exact fixes

- Cap non-crop recovery: in `coinsurancePayoutCents`/`claimPayoutCents`, return `Math.min(lossCents, carriedCents, computed)` and reject `lossCents > sumInsuredCents` in `claim_non_crop_loss` with `INVALID_AMOUNT`; ideally derive the loss from a recorded event/asset rather than the caller (RF-17).
- Enforce `RMA_DEADLINES.salesClosingDay` at enrollment and call `rmaClaimTimeliness` in `report_crop_loss`; wire `rmaFinalPlantingDay` into planting/final-planting coverage (RF-5).
- Either publish real per-head/per-colony rates for `livestock_indemnity`/`bee_disaster` or return a distinct `RATES_PENDING` code so the agent does not wait for money that never comes (RF-14).

## Fixed-seed evidence (seed 1)

`enroll_insurance { aph: 999, projectedPriceCents: 999999, premiumRate: 9, insuredAcres: 40, coverageLevel: 0.8 }` → `OK` with `aph: 205`, `price: 462`, `premium: 51400`, deadlines `74/196/227`, `ignoredArgs: ['aph','projectedPriceCents','premiumRate']`. Non-crop `carried/required = 0` → `requiredCents: 1600000` and `CLAIM_DENIED`. Non-crop `sumInsured 100` with `lossCents 50,000,000` → `OK`, `payoutCents: 50,000,000`.
