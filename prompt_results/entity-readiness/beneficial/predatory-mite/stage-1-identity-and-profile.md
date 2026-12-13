# Stage 1 - Identity and profile

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | `predatory_mite` has one published profile | `{ targetPestIds: ['corn_rootworm'], efficacy: 0.25, costCentsPerAcre: 2000, persistenceDays: 28 }` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (49-56) |
| Bounded | Six-release cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (63) |
| Bounded | Suppression floor | `MIN_SUPPRESSION = 0.4` | `beneficials.ts#MIN_SUPPRESSION` (66) |
| Typed id | Published-id guard | `isBeneficialId` | `beneficials.ts#isBeneficialId` (104-106) |
| Provenance | Register row | `beneficial-predatory-mite-release-band`; `efficacy 0.25; 2000 cents/acre; 28 days`; tagged `beneficial-efficacy-unverified` | `beneficials.ts#beneficialProvenanceId` (236-244); `src/farmbench/catalog/provisional.ts` (865-872) |
| Market lot | Purchasable lot | `beneficial:predatory_mite`, `bee_supply`, `base_price 2000 each` | `src/farmbench/catalog/data/products/bee_supply.json` (111-124) |
| Observation | Profile catalogue | `catalogues.beneficials` | `src/farmbench/engine/observe.ts` (321-328) |
| State read | Active releases projected | `activeBeneficialReleaseView` | `beneficials.ts` (250-279) |

## Trace

- Public surface: `release_beneficials` (`src/farmbench/tools/registry/field-work.ts` 1723) and `scout_field` (698, releases at 993).
- Host crop: corn publishes `corn_rootworm` (`src/farmbench/engine/pests.ts` 349-361); `beneficialTargetsCrop` accepts corn and rejects crops without the guild (`beneficials.ts` 310-326).
- Efficacy 0.25 -> factor `max(0.4, 0.75) = 0.75`; the floor is not binding.
- Identity drift: the prompt says the target is `gray_leaf_spot`; the source says `corn_rootworm`. The source is the settlement authority and is used here.

## Findings

None in the profile itself (identity drift recorded in [verification.md](verification.md)).
