# Findings and fixes - revenue protection guarantee

All findings are **source-verified**; no dispatcher probe was run.

## F-70-1 - "Revenue protection" uses a fixed catalog harvest price and has no projected-price floor

- **Severity:** High (advertised capability materially misleading)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:264` (`indemnityCentsFromPolicy`),
  `src/farmbench/engine/calibrated-finance.ts:251` (`rmaHarvestPriceCentsPerBu`)
- **Why it matters:** the indemnity is `(APH x coverage - actualYield) x harvestPrice x acres`.
  The harvest price is a static per-crop catalog constant, not the run's market close, and the
  guarantee is not floored at the projected price. The payout therefore does not track the actual
  value of the crop and under-pays when the harvest price falls below the projected price - the
  opposite of the expected revenue-protection behaviour.
- **Fix:** at settlement use the recorded market close for the crop and
  `guaranteePrice = max(projectedPriceCents, harvestPriceCents)`; keep the caller unable to set either.
- **Regression scenarios:**
  - Positive: actual yield below APH x coverage with a rising market -> indemnity equals
    `(guaranteeRevenue - actualRevenue)`.
  - Negative: a caller-supplied `projectedPriceCents`/`harvestPriceCents` is ignored and echoed.

## F-70-2 - Unharvested standing acres count as zero actual yield

- **Severity:** High (economically exploitable)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:155-168`
- **Why it matters:** `plantedAcres` sums `harvestLog` acres plus every field with a stand of the
  crop; `harvestedBu` comes only from the harvest log. A field left standing at day 365 drives
  actual yield toward zero and produces the maximum indemnity, while the standing crop still
  contributes to NAV. An agent can collect the indemnity and keep the crop.
- **Fix:** treat standing, harvestable acres at expected yield, or require an adjuster appraisal /
  recorded crop failure before paying; deny when the crop is still standing.
- **Regression scenarios:**
  - Positive: a field with a recorded failure and partial harvest pays the shortfall.
  - Negative: a fully standing, healthy field that reported a loss pays zero indemnity.

## F-70-3 - `aphYieldFromHistory` has no live caller

- **Severity:** Medium (advertised authority dead)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:317`; enrollment
  `src/farmbench/tools/registry/insurance.ts:304`
- **Why it matters:** APH is a catalog constant; documented averaging and short-history backfill never run.
- **Fix:** derive APH from persisted yield history at enrollment.
- **Regression scenarios:**
  - Positive: a documented multi-year history produces the expected average.
  - Negative: a forged `aph` argument leaves the guarantee unchanged.

## F-70-4 - `insurancePremium` is a published calculator with no internal caller

- **Severity:** Medium (misleading surface)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance.ts:22`; only `src/farmbench/public/engine.ts:568`
- **Why it matters:** the documented premium/subsidy split diverges from the enrollment and billing authorities.
- **Fix:** use it at enrollment or remove it and update docs.
- **Regression scenarios:**
  - Positive: quote equals the billed farmer-paid share.
  - Negative: tampering with a caller `premiumRate` does not change the bill.

## F-70-5 - Coverage ladder is narrower than the published rate table and the subsidy is hard-coded

- **Severity:** Low (localized drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:246`, `:306`;
  `src/farmbench/engine/insurance.ts:9`
- **Why it matters:** only 65/75/80/85 are accepted and the subsidy is the literal 0.48, so the disclosed split can be wrong.
- **Fix:** derive the ladder and subsidy from `INSURANCE_RATES` (or publish the RMA-only subset deliberately).

## F-70-6 - The policy `fields` list is ignored when measuring planted acres

- **Severity:** Low (hidden state)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:164-168`
- **Why it matters:** settlement counts every field of the crop, not the fields named on the policy, so a policy's scope and its payout can disagree.
- **Fix:** restrict the planted-acre count to `policy.fields` when non-empty.
