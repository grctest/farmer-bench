# Stage 2: Eligibility

`ecosystemPracticeEligible` must accept only the documented nutrient-management practice on eligible crops and reject a cover-crop or habitat label aimed at this program.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Practice match | `program.practice === practice` | `engine/ecosystem-markets.ts:107-118` | source-verified |
| Eligible crops | `program.eligible_crop_ids.includes(cropId)` (corn/soybean/winter_wheat/oats) | `engine/ecosystem-markets.ts:107-118`; catalog row | source-verified |
| Field/practice eligibility | field exists, acres <= field, required actions filed | `engine/ecosystem-markets.ts:242-275` |
| Required actions | `nutrient_management -> fertilize` | `catalog/ecosystem-markets.ts:20-26`; `engine/ecosystem-markets.ts:229-239` | source-verified |
| Enrollment use | season tool rejects ineligible with `FIELD_PRACTICE_INELIGIBLE` | `tools/registry/programs.ts:1047-1059` | source-verified |
| Catalog-tool use | only `no_field`/`unknown_field` are rejected; other reasons become `pendingEvidence` | `tools/registry/advanced-systems.ts:1604-1619`, `1698` | source-verified |

## Trace
A cover-crop or habitat-strip label aimed at this program fails the practice equality and is rejected (`FIELD_PRACTICE_INELIGIBLE` on the season tool). An eligible crop is required. Note the asymmetry: `enroll_ecosystem_market` does not reject a missing fertilizer operation at enrollment - it records `pendingEvidence` and charges the fee, while the season tool rejects outright. Verification later requires the filed operation.

## Gate classification
- Exposed/Reachable/Executed: **pass**.
- Effective: **partial** - the catalog-contract tool defers practice evidence while still charging the fee.
