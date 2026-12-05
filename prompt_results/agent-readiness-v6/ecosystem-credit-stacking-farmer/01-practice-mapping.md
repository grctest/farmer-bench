# 01 — Practice mapping

Stage question: do all three credit programmes load and does
`ecosystemPracticeEligible` map each to a distinct practice so one action
cannot claim three credits? **Yes (F101-01 resolved); same-field stacking is
separately blocked (stage 03/05).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Catalog load | `programs.json`: `eco-carbon-cover` (carbon, `cover_crop`, corn/soybean/winter_wheat, 5y, fee 350, price 1,800), `eco-water-quality` (water_quality, `nutrient_management`, +oats, 3y, soil_test, fee 250, price 900), `eco-biodiversity` (biodiversity, `habitat_strip`, corn/soybean/pumpkin/alfalfa, 5y, remote_sensing, fee 400, price 2,200) | source-verified |
| Eligibility | `ecosystemPracticeEligible` requires exact `program.practice === practice` and crop in `eligible_crop_ids` (`ecosystem-markets.ts:107-118`); enrollment throws otherwise (`:155-159`) | source-verified |
| Distinct evidence sets | `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS = {cover_crop:['plant'], nutrient_management:['fertilize'], habitat_strip:['plant','terminate']}` (`catalog/ecosystem-markets.ts:20-26`); `requiredActionsForPractice` prefers this table, falls back to keyword rules (`ecosystem-markets.ts:229-239`) | source-verified |
| Evidence evaluation | `evaluatePracticeEvidence` requires every required action present among agent-filed, non-advisory ops-log rows on the field (`verification.ts:604-631`) | source-verified |
| Committed test | "each catalog practice requires a distinct operations-log action set" + "one filed action cannot substantiate every catalog practice" (`tests/ecosystem-evidence.test.ts:51-83`) | committed-artifact |

## Trace

Catalog programmes → enroll tools check practice/crop eligibility → record
carries `practice` → verify recomputes `requiredActionsForPractice(practice)`
and matches against state ops-log. One `plant` filing satisfies cover-crop
only; nutrient-management needs `fertilize`; habitat needs `plant` **and**
`terminate`. F101-01 as stated in the prompt (all `['plant']`) no longer
exists in source.

## Residual

Distinct *evidence* does not mean distinct *claims*: the stacking guard
(stage 03) still allows only one programme per field-year even when all three
evidence sets are genuinely filed on the same field. That is design-pinned by
committed test and lat.md (`marketing-channels.md:61` "one claim per
field-year"); disclosure gap is F101-04.
