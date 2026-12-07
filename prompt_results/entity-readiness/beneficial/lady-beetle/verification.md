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
