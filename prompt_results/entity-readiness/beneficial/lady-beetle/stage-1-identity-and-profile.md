# Stage 1 - Identity and profile

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | `lady_beetle` has one published profile | `BENEFICIAL_PROFILES.lady_beetle = { targetPestIds: ['soybean_aphid'], efficacy: 0.35, costCentsPerAcre: 1800, persistenceDays: 30 }` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (25-32) |
| Bounded | Six-release cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (63) |
| Bounded | Suppression floor | `MIN_SUPPRESSION = 0.4` (exported) | `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (66) |
| Typed id | Published-id guard | `isBeneficialId` uses `Object.hasOwn(BENEFICIAL_PROFILES, value)` | `src/farmbench/engine/beneficials.ts#isBeneficialId` (104-106) |
| Provenance | Profile backed by provisional register row | `beneficialProvenanceId('lady_beetle')` = `beneficial-lady-beetle-release-band`; register row carries `efficacy 0.35; 1800 cents/acre; 30 days` tagged `beneficial-efficacy-unverified` | `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` (236-244); `src/farmbench/catalog/provisional.ts` (837-845) |
| Market lot | Purchasable input lot | `beneficial:lady_beetle`, category `bee_supply`, `base_price 1800 each` | `src/farmbench/catalog/data/products/bee_supply.json` (66-79) |
| Observation | Static profile catalogue exposed | `catalogues.beneficials` maps every profile's id, targets, efficacy, cost, persistence with `enablingTool: 'release_beneficials'` | `src/farmbench/engine/observe.ts#buildObservation` (321-328) |
| State read | Active releases projected from state | `activeBeneficialReleaseView` filters by `isActiveBeneficialRelease` and publishes id, beneficialId, targets, daysRemaining, suppression, enablingTool | `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (250-279) |

## Trace

- Public surface: `release_beneficials` (`src/farmbench/tools/registry/field-work.ts` 1723) and `scout_field` (698) both read the profile; `scout_field` returns `beneficialReleases` from `activeBeneficialReleaseView` (`field-work.ts` 993).
- The profile is a `const` object; `targetPestIds` is the only authority for crop compatibility (`beneficialTargetsCrop`, `beneficials.ts` 319-326) and suppression targeting (`beneficialSuppression`, 360-383).
- `cropRelevantPestIds('soybean')` includes `soybean_aphid` because `PEST_PROFILES.soybean_aphid.cropIds` contains `soybean` (`src/farmbench/engine/pests.ts` 363-374).
- No duplicate profile id exists: the four ids are distinct keys of one object literal.

## Findings

None. The profile, cap, floor, provenance and catalogue reads match the prompt's declared identity.
