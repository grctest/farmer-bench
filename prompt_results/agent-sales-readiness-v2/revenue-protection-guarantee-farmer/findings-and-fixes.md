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

Re-verified: `indemnityCentsFromPolicy` (`insurance-engine.ts:264-292`) still multiplies the
shortfall by the catalog harvest price (`:281-285`) with no `max(projected, harvest)` floor
(source-verified).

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

Re-verified: `insurance-night.ts:155-168` still sums `harvestLog` acres plus every standing field
into `plantedAcres` while `harvestedBu` comes only from `harvestLog`; the standing crop stays in NAV
through `growingCropValueCents` (`scoring.ts:1214`) (source-verified).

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

Re-verified: `aphYieldFromHistory` (`insurance-engine.ts:317-355`) still has no caller under
`src/farmbench`; enrollment still stores `profile.aphBuPerAcre` (`registry/insurance.ts:304`)
(source-verified by grep).

## F-70-4 - `insurancePremium` is a published calculator with no internal caller

- **Severity:** Medium (misleading surface)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance.ts:22`; only `src/farmbench/public/engine.ts:568`
- **Why it matters:** the documented premium/subsidy split diverges from the enrollment and billing authorities.
- **Fix:** use it at enrollment or remove it and update docs.
- **Regression scenarios:**
  - Positive: quote equals the billed farmer-paid share.
  - Negative: tampering with a caller `premiumRate` does not change the bill.

Re-verified: `insurancePremium` (`engine/insurance.ts:22-41`) is only re-exported
(`public/engine.ts:568`, `public/engine-finance.ts:86`); there is no engine caller (source-verified).

## F-70-5 - Coverage ladder is narrower than the published rate table and the subsidy is hard-coded

- **Severity:** Low (localized drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:246`, `:306`;
  `src/farmbench/engine/insurance.ts:9`
- **Why it matters:** only 65/75/80/85 are accepted and the subsidy is the literal 0.48, so the disclosed split can be wrong.
- **Fix:** derive the ladder and subsidy from `INSURANCE_RATES` (or publish the RMA-only subset deliberately).

Re-verified: ladder `[65,75,80,85]` (`registry/insurance.ts:246-252`), literal `subsidyPct: 0.48`
(`:306`) against `INSURANCE_RATES` 0.5-0.85 (`engine/insurance.ts:9-18`) (source-verified). Note the
RMA premium table only defines 65/75/80/85, so the narrow ladder may be deliberate; the hard-coded
subsidy is the stronger half of this finding.

## F-70-6 - The policy `fields` list is ignored when measuring planted acres

- **Severity:** Low (hidden state)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:164-168`
- **Why it matters:** settlement counts every field of the crop, not the fields named on the policy, so a policy's scope and its payout can disagree.
- **Fix:** restrict the planted-acre count to `policy.fields` when non-empty.

Re-verified: `policy.fields` is consumed only by disaster-aid (`disaster-aid.ts:181`), never by
indemnity settlement (`insurance-night.ts:164-168`, `insurance-engine.ts:269-279`)
(source-verified).

## New findings (enhancement pass)

## NEW-01 - Late-planting guarantee reduction is a published helper with no caller

- **Severity:** Low (localized dead capability)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance.ts:44-47` (`latePlantingGuaranteeFactor`);
  `src/farmbench/engine/calibrated-finance.ts:222-223` (`latePlantingMaxDays`,
  `latePlantingLossPctPerDay`); only re-exported at `src/farmbench/public/engine.ts:591` and
  `src/farmbench/public/engine-finance.ts:87`.
- **Why it matters:** the RMA calendar publishes a 25-day late-planting window at 1%/day, but
  neither the factor nor the two deadline constants have a caller. Final-planting deadlines are
  enforced by planting work orders (`timing-curves.ts:987-1025`), so late planting is reachable
  while the full catalog APH guarantee is kept - the same dead-authority class as F-70-3.
- **Fix:** at policy creation (or settlement) apply the factor from days past the crop's final
  planting day, store it on the policy and echo it in the enrollment result; keep caller arguments
  unable to set it.
- **Regression scenarios:**
  - Positive: planting 10 days late at 80% coverage yields a guarantee per acre of
    `APH x 0.8 x price x 0.9` (the 25-day/1%-per-day band), not the on-time guarantee.
  - Negative: on-time planting is unchanged, and a caller-supplied guarantee factor is ignored
    and echoed.

## NEW-02 - The premium subsidy is applied twice (RMA producer premium billed as if gross)

- **Severity:** Medium (economic authority inconsistency)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:308` stores
  `rmaInsurancePremiumCents(...)` - documented as the "enterprise-unit producer premium"
  (`calibrated-finance.ts:227`, `insurance-engine.ts:232-242`); then
  `src/farmbench/engine/finance/insurance-night.ts:75-78` bills
  `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)` (x (1 - 0.48));
  `src/farmbench/engine/finance/obligations-night.ts:159` repeats the same read.
- **Why it matters:** an RMA producer premium is the farmer-paid share after subsidy. Treating it
  as a gross premium and applying the 48% subsidy again makes the farmer pay 52% of the published
  producer premium, and the enrollment readout does not equal the day-227 bill. Either the table is
  gross (then its name and the `lat.md` "gross premium" wording are wrong) or billing
  double-subsidizes. Either way there are two authorities for the same number.
- **Fix:** pick one basis. If the table is the producer share, bill `policy.premiumCents` directly
  and keep `subsidyPct` for disclosure only; if it is gross, rename it and derive the producer share
  once. Add an invariant that the billed farmer share equals the enrollment readout.
- **Regression scenarios:**
  - Positive: the day-227 bill equals the premium readout returned at enrollment for every coverage
    level, and a 65% policy and an 80% policy each bill their own published table premium.
  - Negative: a caller-supplied `premiumRate`/`subsidyPct` cannot change the bill.

## Enhancement pass summary

| ID | Original severity | Disposition |
| --- | --- | --- |
| F-70-1 | High | Confirmed |
| F-70-2 | High | Confirmed |
| F-70-3 | Medium | Confirmed |
| F-70-4 | Medium | Confirmed |
| F-70-5 | Low | Confirmed |
| F-70-6 | Low | Confirmed |
| NEW-01 | - | New (Low) |
| NEW-02 | - | New (Medium) |

Counts: confirmed 6, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 2.
No runtime probe was run; all dispositions are source-verified.
