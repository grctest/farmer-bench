# Findings and fixes - prevented-planting indemnity

All findings are **source-verified**; no dispatcher probe was run.

## F-69-1 - Prevented planting pays without proving the acres were unplanted

- **Severity:** Critical (money mint)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:602` (`claim_prevented_planting`),
  `src/farmbench/engine/insurance-engine.ts:447` (`settleDuePreventedPlanting`)
- **Why it matters:** the handler validates policy, active event, coverage start, acreage report and
  acres <= filed/insured. It never checks that the claimed acres have no crop stand and were not
  harvested, and settlement pays the scheduled amount unconditionally. An agent can plant and
  harvest the same acres and still collect a full prevented-planting indemnity, and the year-end
  crop indemnity is a separate path. That is a straight cash mint.
- **Fix:** in the handler, require each claimed acre to be unplanted for the year (no `cropStand`
  on the fields and no `harvestLog` entries for the crop/acres) and persist the claimed acres so
  the cap is cumulative. In settlement, re-check the persisted claim still resolves to unplanted
  acres before posting; otherwise drop it with a specific notice.
- **Regression scenarios:**
  - Positive: acres with no stand and no harvest log, one active flood event -> exactly one
    `PREVENTED_PLANTING_PAID` posting.
  - Negative: plant and harvest the crop, then claim prevented planting on those acres -> refused,
    zero cash movement.

## F-69-2 - Dedupe is per event, so multiple events re-pay the same acres

- **Severity:** High (economically exploitable)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:438` (`preventedPlantingClaimKey`),
  `src/farmbench/tools/registry/insurance.ts:692`
- **Why it matters:** the claim key includes `eventId`. Two eligible events in one year (`flood`
  then `drought`) each get a full indemnity for the same acres, up to the insured/filed cap each
  time. RMA prevented planting is one coverage per crop year.
- **Fix:** track claimed acres per policy/year and cap the sum at filed/insured acres, or key the
  paid marker on `policyId + yearIndex`.
- **Regression scenarios:**
  - Positive: one event -> pays once.
  - Negative: file flood then drought on the same acres -> second claim pays zero (or only the
    unclaimed acre remainder).

## F-69-3 - `aphYieldFromHistory` has no live caller

- **Severity:** Medium (advertised authority dead)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance-engine.ts:317`; enrollment at
  `src/farmbench/tools/registry/insurance.ts:304`
- **Why it matters:** APH is a fixed catalog constant; documented history averaging/backfill never
  runs, and there is no persisted history to inspect.
- **Fix:** derive APH from persisted harvest history at enrollment and persist the years used.
- **Regression scenarios:**
  - Positive: a 6-year history averages the documented years.
  - Negative: a forged `aph` argument leaves premium and guarantee unchanged.

## F-69-4 - Final planting day and Dec 10 cutoff are not enforced on claims

- **Severity:** Medium (material compliance gap)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/calibrated-finance.ts:241` (`rmaFinalPlantingDay`),
  `:259` (`rmaClaimTimeliness`); handler `src/farmbench/tools/registry/insurance.ts:602`
- **Why it matters:** `finalPlantingDay` is stored and echoed but never checked, and timeliness is
  only applied to crop-loss reports. A prevented-planting claim filed after the final planting
  date (or after the Dec 10 cutoff) still pays.
- **Fix:** reject claims after the crop's final planting day and after `RMA_DEADLINES.dec10CutoffDay`,
  using the same reason codes as the crop-loss path.
- **Regression scenarios:**
  - Positive: claim before the final planting day -> accepted.
  - Negative: claim after it -> `INSURANCE_CLAIM_LATE`/`VALIDATION_ERROR`, no scheduled item.

## F-69-5 - `insurancePremium` is a published calculator with no internal caller

- **Severity:** Medium (misleading surface)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/insurance.ts:22`; only export reference
  `src/farmbench/public/engine.ts:568`
- **Why it matters:** the documented premium/subsidy split is not the one used by enrollment
  (`rmaInsurancePremiumCents`) or billing (`insuranceSubsidyCents`). Two authorities can drift.
- **Fix:** route enrollment through `insurancePremium`, or delete it and update the docs.
- **Regression scenarios:**
  - Positive: the helper's farmer-paid share equals the share billed by Night.
  - Negative: changing `INSURANCE_RATES` changes both the quote and the bill together.

## F-69-6 - Enrollment hard-codes a 48% subsidy instead of the coverage ladder

- **Severity:** Low (localized authority drift)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/insurance.ts:306`; ladder
  `src/farmbench/engine/insurance.ts:9`
- **Why it matters:** the reported subsidy can disagree with the published rate for the chosen
  coverage level.
- **Fix:** set `subsidyPct` from the matching `INSURANCE_RATES` row.
- **Regression scenarios:**
  - Positive: 85% coverage reports the 38% subsidy.
  - Negative: a caller-supplied `subsidyPct` is ignored and echoed.
