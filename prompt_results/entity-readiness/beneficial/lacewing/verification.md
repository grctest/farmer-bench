# Verification - lacewing release

## Method

Source-first audit of the current tree (`src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/agronomy.ts`):

- Profile: soybean_aphid + corn_rootworm, 0.3 efficacy, 2,200c/acre, 35 days.
- Cap 6 active releases; active-only counting across years.
- Suppression floored at 0.4 from the strongest active release; consumed by agronomy's crop-relevant suppression which reaches field pest quality.
- Release validation, optional input-lot consumption, cash charge and ledger posting.

## Not verified

- Any runtime effect or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified in place against the current tree; no runtime probe (runtime not re-probed). Fixed setup for any future run: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days.

Re-verified (source-verified):

- `BENEFICIAL_PROFILES.lacewing` = soybean_aphid + corn_rootworm, 0.3, 2,200c, 35 days (`beneficials.ts:33-40`); cap 6 (63); `MIN_SUPPRESSION = 0.4` (66).
- `releaseBeneficials` validation, active-only cap, optional single lot consumption, per-acre cash charge and ledger posting (`beneficials.ts:133-221`).
- Settlement seam: `beneficialSuppression` (360-383) -> `cropRelevantBeneficialSuppression` (335-357) -> `fieldPestSuppression` (`agronomy.ts:814-832`) -> `fieldPestQuality` at harvest (`agronomy.ts:1655-1674`); scouting uses `beneficialFieldFactor` (`field-work.ts:760-788`). Corrected: the two helpers are siblings, not a chain.
- Pest relevance: `beneficialTargetsCrop` needs at least one target to be crop-relevant (`beneficials.ts:319-326`; `PEST_PROFILES` at `pests.ts:349-376`). Corrected: "both target pest ids" was overstated.
- Observation: active releases are published by `scout_field` (`field-work.ts:975`) and field observation (`observe-alerts.ts:3030`).
- Catalog: `beneficial:lacewing` exists at `bee_supply.json:80-94` (unit "each", 2,200c); the provisional band is per acre (`provisional.ts:846-854`).
- NEW-01: lot consumption does not offset the per-acre cash charge (`beneficials.ts:159-175, 202`).

Queries/reads used: `read` of `beneficials.ts`, `agronomy.ts:800-840` and `1600-1674`, `field-work.ts:750-789`, `920-1000`, `1690-1770`, `greenhouse.ts:140-213`, `observe-alerts.ts:3005-3045`, `pests.ts:300-419`, `bee_supply.json:55-126`, `provisional.ts:828-877`; `grep` for `cropRelevantBeneficialSuppression|beneficialFieldFactor|activeBeneficialReleaseView`, `release_beneficials`, `beneficial:`, `soybean_aphid|corn_rootworm`.

Evidence-class summary: all enhancement claims are source-verified; none are runtime-probed. Could not re-verify: the suppression-to-yield/grade elasticity and entity profitability at runtime.
