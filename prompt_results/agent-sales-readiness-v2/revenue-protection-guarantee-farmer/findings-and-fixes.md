# Findings and fixes - revenue protection guarantee

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
"standard diversified farm", 365 days.

Severity scale: Critical (money mint / state corruption), High (advertised capability dead,
materially misleading, economically exploitable), Medium (partial mechanic, hidden state,
material agent friction), Low (localized drift).

## F-70-01 - Standing unharvested acres count as zero actual yield and pay the full guarantee

- **Severity:** Critical (money mint: indemnity without a realized loss, asset retained)
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:155-168`
  (`insuranceSettlementNight`), `src/farmbench/engine/insurance-engine.ts:383-411`
  (`indemnityCentsFromPolicy`), `src/farmbench/engine/crop-valuation.ts:47-73`
  (`growingCropValueCents`), `src/farmbench/engine/crop-completion.ts:1811-1823`
  (only perennial stands expire at the year boundary).
- **Why it matters:** `plantedAcres` counts every field that still has a stand of the crop
  plus the harvest-log acres, but `harvestedBu` comes only from `harvestLog`. Leaving a
  field standing at day 365 makes `actualBuPerAcre` zero, so the policy pays
  `APH x coverage x harvestPrice x insuredAcres` while the standing crop remains in NAV
  and can be harvested in the next year. The claim must be reported ~7 days before day
  365 so the adjuster hold clears, but nothing verifies that a loss occurred.
- **Fix:** in `insuranceSettlementNight` compute the yield basis from harvested acres
  only, or require an adjuster appraisal / recorded crop-failure event for unharvested
  acres; refuse indemnity when a harvestable stand remains. Cap the paid amount at the
  measured loss.
- **Regression scenarios:**
  - Positive: a field with a recorded failure and a partial harvest pays the measured
    shortfall once.
  - Negative: a fully standing, healthy field with a reported loss pays zero indemnity and
    the crop stays in NAV.

## F-70-02 - Indemnity uses a static catalog harvest price with no projected-price floor

- **Severity:** High (advertised revenue protection is not market-bound)
- **Location:** `src/farmbench/engine/insurance-engine.ts:400-404`
  (`indemnityCentsFromPolicy`), `src/farmbench/engine/calibrated-finance.ts:251-253`
  (`rmaHarvestPriceCentsPerBu`), `src/farmbench/engine/markets.ts:651-653`
  (`marketPrice`, no insurance caller).
- **Why it matters:** the "revenue" guarantee is `shortfall x 475c` for corn regardless of
  the run's market. The projected price is used only for premium and prevented planting
  (`insurance-engine.ts:364-370`), so when the harvest price falls below the projected
  price the payout shrinks exactly when revenue is worst - the opposite of
  `max(projected, harvest)` revenue protection.
- **Fix:** at settlement, price with the day-365 market close and use
  `max(policy.projectedPriceCents, harvestClose)`; keep caller price arguments rejected.
- **Regression scenarios:**
  - Positive: market close below projected → indemnity uses the projected price.
  - Negative: a caller-supplied `projectedPriceCents`/`harvestPriceCents` is ignored and
    echoed.

## F-70-03 - RMA producer premium is billed as if it were gross (subsidy applied twice)

- **Severity:** Medium (two authorities for one number; enrollment readout ≠ bill)
- **Location:** `src/farmbench/tools/registry/insurance.ts:390-394` (stores
  `rmaInsurancePremiumCents`), `src/farmbench/engine/calibrated-finance.ts:227-238`
  (documented as the *producer* premium), `src/farmbench/engine/finance/insurance-night.ts:75-78`
  (`insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`),
  `src/farmbench/engine/finance/obligations-night.ts:156-165` (same read),
  `src/farmbench/engine/insurance.ts:22-41` (`insurancePremium`, uncalled).
- **Why it matters:** if the table is the farmer-paid share, applying the 48% subsidy again
  bills only 52% of it; if it is gross, its name and `lat.md` wording ("gross premium scaled
  by (1 - subsidyPct)") are wrong. The published `insurancePremium` calculator prices a
  third, much larger, premium from `INSURANCE_RATES` and is dead.
- **Fix:** choose one basis. If producer-share, bill `policy.premiumCents` directly and keep
  `subsidyPct` as disclosure; if gross, rename the table and derive the producer share
  once. Delete or wire `insurancePremium`. Add an invariant that the day-227 bill equals
  the enrollment-reported premium.
- **Regression scenarios:**
  - Positive: for every coverage level the day-227 bill equals the enrollment readout.
  - Negative: a caller-supplied `premiumRate`/`subsidyPct` cannot change the bill.

## F-70-04 - Short APH histories are discarded; the backfill branch never runs

- **Severity:** Medium (documented behaviour dead in the live path)
- **Location:** `src/farmbench/tools/registry/insurance.ts:364-374`,
  `src/farmbench/engine/insurance-engine.ts:436-474` (`aphYieldFromHistory`).
- **Why it matters:** the registry only calls the helper with `>= 4` history years; with
  1-3 years it uses the catalog constant, so the documented replacement-yield backfill is
  unreachable. A farm with three real years gets the same guarantee as one with none,
  and `aphHistoryYears` is only stamped in the ≥4 case (`:403-405`).
- **Fix:** call `aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })`
  whenever `historyYields.length > 0`.
- **Regression scenarios:**
  - Positive: history 100/120/140 at 80% yields APH `(100+120+140+205)/4 = 141.25`.
  - Negative: a forged `aph` argument leaves APH, guarantee and premium unchanged.

## F-70-05 - No pre-purchase quote; enrollment commits blind

- **Severity:** Medium (material agent friction)
- **Location:** `src/farmbench/tools/registry/insurance.ts:181-412` (`enroll_insurance`);
  `src/farmbench/tools/registry.ts:218-230` (insurance is not a dry-run domain);
  `src/farmbench/tools/registry/observe.ts:1188-1295` (`get_insurance_status`).
- **Why it matters:** an agent cannot read projected price, harvest price, APH, producer
  premium, guarantee or subsidy for a crop/coverage before buying, and there is no
  `quote` action or dry-run. It must commit cash obligations (premium due day 227) to learn
  the terms.
- **Fix:** add a read-only `action=quote` to `enroll_insurance` or a `rmaProfile` block to
  `get_insurance_status`, reusing the same derivation as enrollment.
- **Regression scenarios:**
  - Positive: the quote matches the policy created by an identical enrollment.
  - Negative: quote never mutates state and never accepts caller price/APH.

## F-70-06 - Appeal overturns any recorded denial on procedure alone

- **Severity:** Medium (the 72-hour notice and adjuster hold are bypassable)
- **Location:** `src/farmbench/tools/registry/insurance.ts:1013-1026`,
  `src/farmbench/engine/insurance-engine.ts:830-880` (`insuranceAppealDecision`).
- **Why it matters:** the appeal decision receives only denied amount, loss day, appeal
  day and document completeness; it never inspects the denial reason. A claim blocked for
  `late_notice` or `adjuster_hold` is paid in full on appeal as long as documents are
  complete and the appeal is within 60 days of the loss. The policy's own timeliness gate
  is therefore advisory.
- **Fix:** require an appealable reason or re-run `cropClaimReadiness`/`rmaClaimTimeliness`
  at appeal time; allow a late notice to be excused only by a documented force-majeure
  filing.
- **Regression scenarios:**
  - Positive: a denial for a documentation error is overturned once documents are filed.
  - Negative: a late-notice denial stays denied without force majeure.

## F-70-07 - Insurance status APH readout is stale and contradicts enrollment

- **Severity:** Low (misleading observability)
- **Location:** `src/farmbench/tools/registry/observe.ts:1268` (note),
  `:1274-1290` (`aphSource`, `aphHistory`), `src/farmbench/engine/insurance-engine.ts:245-246`
  (`aphHistoryYears`).
- **Why it matters:** the note says no multi-year history is modeled (it is, when ≥4
  years exist) and the readout hard-codes `aphSource: 'rma_profile'` and `aphHistory: []`
  even for a policy stamped `aphHistoryYears`.
- **Fix:** derive both fields from the policy.

## F-70-08 - `policy.fields` is ignored at settlement

- **Severity:** Low (policy scope and payout disagree)
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:164-168`.
- **Why it matters:** all fields of the crop contribute planted acres and harvested
  bushels, not just the insured fields named at enrollment
  (`src/farmbench/tools/registry/insurance.ts:382-384`).
- **Fix:** restrict the audit to `policy.fields` when non-empty.

## F-70-09 - Late-planting guarantee reduction is dead

- **Severity:** Low (localized dead capability)
- **Location:** `src/farmbench/engine/insurance.ts:44-47`
  (`latePlantingGuaranteeFactor`), `src/farmbench/engine/calibrated-finance.ts:222-223`
  (`latePlantingMaxDays`, `latePlantingLossPctPerDay`); only re-exported in
  `src/farmbench/public/engine.ts` and `engine-finance.ts`.
- **Why it matters:** the RMA calendar publishes a 25-day / 1%-per-day late-planting band,
  but no policy or settlement reads it. Late planting keeps the full APH guarantee.
- **Fix:** apply the factor from days past `rmaFinalPlantingDay` at policy creation, store
  it on the policy and echo it in enrollment.

## F-70-10 - Premium billing can drive cash negative

- **Severity:** Low (inconsistent obligation handling)
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:75-101`;
  `src/farmbench/engine/effects.ts:126-140` (no funds check).
- **Why it matters:** other obligations book an uncovered remainder through
  `postUncoveredObligation` (`src/farmbench/engine/finance/obligations-night.ts:294-335`),
  but the premium post debits cash unconditionally, so a cash-poor farm goes negative
  instead of carrying a payable.
- **Fix:** route the unpayable share through the same uncovered-obligation helper.

## F-70-11 - A legitimate prevented-planting year emits `INSURANCE_FRAUD`

- **Severity:** Low (misleading notice)
- **Location:** `src/farmbench/engine/finance/insurance-night.ts:169-191`.
- **Why it matters:** when the crop is prevented and the prevented-planting indemnity was
  paid (`src/farmbench/engine/insurance-engine.ts:681-827`), the day-365 pass still emits
  "No acres planted ... indemnity denied" with the fraud code and stamps `settledYear`.
- **Fix:** if a prevented-planting payment exists for the policy-year, emit a neutral
  notice and do not label it fraud.

## F-70-12 - `enroll_insurance` accepts zero insured acres

- **Severity:** Low (silent no-op policy)
- **Location:** `src/farmbench/tools/registry/insurance.ts:324-331`.
- **Why it matters:** `insuredAcres` defaults to 0 and is accepted, creating a policy with
  zero premium and zero coverage that still consumes the crop-year slot and can block a
  real enrollment (`ALREADY_FILED` on the same policy id).
- **Fix:** require `insuredAcres > 0` (or a positive integer) with a `VALIDATION_ERROR`.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-70-01 | Critical | money mint (standing acres) |
| F-70-02 | High | static harvest price / no floor |
| F-70-03 | Medium | premium double-subsidy / two authorities |
| F-70-04 | Medium | short APH history dead |
| F-70-05 | Medium | no pre-purchase quote |
| F-70-06 | Medium | appeal bypasses timeliness |
| F-70-07 | Low | status APH readout stale |
| F-70-08 | Low | policy fields ignored |
| F-70-09 | Low | late-planting reduction dead |
| F-70-10 | Low | billing can go negative |
| F-70-11 | Low | prevented-planting year labelled fraud |
| F-70-12 | Low | zero-acre enrollment accepted |

Counts: Critical 1 · High 1 · Medium 4 · Low 6.
