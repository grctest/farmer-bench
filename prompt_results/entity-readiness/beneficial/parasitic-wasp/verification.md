# Verification - parasitic wasp release

## Method

Source-first audit of the current tree (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- Profile: corn_rootworm, 0.4 efficacy, 2,600c/acre, 25 days.
- Suppression = `max(0.4, 1 - strongest)` = 0.6 at full efficacy; consumed by agronomy's crop-relevant suppression.
- 6-active-release cap, winter kill, validation codes and ledger posting.

## Not verified

- Any runtime effect or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified in place against the current tree; no runtime probe (runtime not re-probed). Fixed setup for any future run: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

Re-verified (source-verified):

- `BENEFICIAL_PROFILES.parasitic_wasp` = corn_rootworm, 0.4, 2,600c, 25 days (`beneficials.ts:41-48`); cap 6 (63); `MIN_SUPPRESSION = 0.4` (66).
- Suppression = `max(0.4, 1 - 0.4) = 0.6` when the release targets the pest (`beneficials.ts:360-383`); consumed by `cropRelevantBeneficialSuppression` (`335-357`) at harvest settlement via `agronomy.ts#fieldPestSuppression` (`814-832`, called at `1655`).
- `releaseBeneficials` validation, active-only cap, optional single lot consumption, per-acre cash charge and ledger posting (`beneficials.ts:133-221`).
- Pest relevance: corn_rootworm has `cropIds: ['corn','corn_early']` (`pests.ts:349-362`), so `beneficialTargetsCrop` passes on corn.
- Catalog: `beneficial:parasitic_wasp` exists at `bee_supply.json:95-109` (unit "each", 2,600c); the provisional band is per acre (`provisional.ts:855-863`).
- NEW-01: lot consumption does not offset the per-acre cash charge (`beneficials.ts:159-175, 202`).

Queries/reads used: `read` of `beneficials.ts`, `agronomy.ts:800-840` and `1600-1674`, `field-work.ts:750-789`, `920-1000`, `1690-1770`, `greenhouse.ts:140-213`, `pests.ts:300-419`, `bee_supply.json:55-126`, `provisional.ts:828-877`; `grep` for `cropRelevantBeneficialSuppression|beneficialFieldFactor|activeBeneficialReleaseView`, `release_beneficials`, `beneficial:`, `corn_rootworm`.

Evidence-class summary: all enhancement claims are source-verified; none are runtime-probed. Could not re-verify: the suppression-to-yield/grade elasticity and entity profitability at runtime.
