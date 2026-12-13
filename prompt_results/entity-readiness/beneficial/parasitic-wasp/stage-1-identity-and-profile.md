# Stage 1 - Identity and profile

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | `parasitic_wasp` has one published profile | `{ targetPestIds: ['corn_rootworm'], efficacy: 0.4, costCentsPerAcre: 2600, persistenceDays: 25 }` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (41-48) |
| Bounded | Six-release cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (63) |
| Bounded | Suppression floor | `MIN_SUPPRESSION = 0.4` | `beneficials.ts#MIN_SUPPRESSION` (66) |
| Typed id | Published-id guard | `isBeneficialId` | `beneficials.ts#isBeneficialId` (104-106) |
| Provenance | Register row | `beneficial-parasitic-wasp-release-band`; `efficacy 0.40; 2600 cents/acre; 25 days`; tagged `beneficial-efficacy-unverified` | `beneficials.ts#beneficialProvenanceId` (236-244); `src/farmbench/catalog/provisional.ts` (856-863) |
| Market lot | Purchasable lot | `beneficial:parasitic_wasp`, `bee_supply`, `base_price 2600 each` | `src/farmbench/catalog/data/products/bee_supply.json` (96-109) |
| Observation | Profile catalogue | `catalogues.beneficials` | `src/farmbench/engine/observe.ts` (321-328) |
| State read | Active releases projected | `activeBeneficialReleaseView` | `beneficials.ts` (250-279) |

## Trace

- Public surface: `release_beneficials` (`src/farmbench/tools/registry/field-work.ts` 1723) and `scout_field` (698, releases at 993).
- Host crop: corn publishes `corn_rootworm` (`src/farmbench/engine/pests.ts` 349-361); `beneficialTargetsCrop` accepts corn and rejects crops without the guild (`beneficials.ts` 310-326).
- Efficacy 0.40 equals `MIN_SUPPRESSION`'s complement boundary: the factor is `max(0.4, 0.6) = 0.6`, so the floor is not binding for this species.

## Findings

None.
