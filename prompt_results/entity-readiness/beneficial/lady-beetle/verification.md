# Verification - lady beetle release

## Method

Source-first audit of the current tree. Verified in this session (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- `BENEFICIAL_PROFILES.lady_beetle` = soybean_aphid, 0.35 efficacy, 1,800c/acre, 30 days.
- `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`; active-only counting via `isActiveBeneficialRelease` (winter kill by year).
- `MIN_SUPPRESSION = 0.4`; `beneficialSuppression` returns `max(0.4, 1 - strongest)`.
- `releaseBeneficials`: field/product/crop/compatibility validation, cap, optional inventory lot consumption, cash charge `acres * costCentsPerAcre`, `crop_protection`/`cash` posting.
- `cropRelevantBeneficialSuppression` is imported and called by `agronomy.ts` (line 826), which reaches field pest quality.

## Not verified

- Any runtime effect or economic outcome (no probe): the suppression-to-yield/grade elasticity was not exercised.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified in place against the current tree; no runtime probe (runtime not re-probed). Fixed setup for any future run: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

Re-verified (source-verified):

- `BENEFICIAL_PROFILES.lady_beetle` = soybean_aphid, 0.35, 1,800c, 30 days (`beneficials.ts:24-32`); `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` (63); `MIN_SUPPRESSION = 0.4` (66).
- `releaseBeneficials` validates field/product/crop/compatibility, counts active releases only, consumes at most one matching lot, charges `max(1, round(acres * costCentsPerAcre))`, and posts `crop_protection`/`cash` (`beneficials.ts:133-221`).
- Settlement seam: `beneficialSuppression` (360-383) -> `cropRelevantBeneficialSuppression` (335-357) -> `agronomy.ts#fieldPestSuppression` (814-832) -> `fieldPestQuality` at harvest (`agronomy.ts:1655-1674`). The scouting read uses `beneficialFieldFactor` (`field-work.ts:760-788`). `agronomy.ts:826` is still the call site cited by the report.
- Observation: `activeBeneficialReleaseView` is published by `scout_field` (`field-work.ts:975`) and field observation (`observe-alerts.ts:3030`).
- Catalog: `beneficial:lady_beetle` exists at `bee_supply.json:66-79` (unit "each", 1,800c); the provisional band is per acre (`provisional.ts:837-845`). The lot-consumption path is therefore reachable.
- NEW-01: lot consumption does not offset the per-acre cash charge (`beneficials.ts:159-175, 202`).

Queries/reads used: `read` of `beneficials.ts`, `agronomy.ts:800-840` and `1600-1674`, `field-work.ts:750-789`, `920-1000`, `1690-1770`, `greenhouse.ts:140-213`, `observe-alerts.ts:3005-3045`, `bee_supply.json:55-126`, `provisional.ts:828-877`, `source-register.ts:1448-1510`; `grep` for `cropRelevantBeneficialSuppression|beneficialFieldFactor|activeBeneficialReleaseView`, `release_beneficials`, `beneficial:`, `SOYBEAN_APHID|corn_rootworm`.

Evidence-class summary: all enhancement claims are source-verified; none are runtime-probed. Could not re-verify: the suppression-to-yield/grade elasticity and entity profitability at runtime.
