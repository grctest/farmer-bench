# Stage 1 - Identity and profile

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Exposed | `lacewing` has one published profile | `BENEFICIAL_PROFILES.lacewing = { targetPestIds: ['soybean_aphid', 'corn_rootworm'], efficacy: 0.3, costCentsPerAcre: 2200, persistenceDays: 35 }` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (33-40) |
| Bounded | Six-release cap | `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (63) |
| Bounded | Suppression floor | `MIN_SUPPRESSION = 0.4` | `beneficials.ts#MIN_SUPPRESSION` (66) |
| Typed id | Published-id guard | `isBeneficialId` | `beneficials.ts#isBeneficialId` (104-106) |
| Provenance | Register row exists | `beneficialProvenanceId('lacewing')` = `beneficial-lacewing-release-band`; row reads `efficacy 0.30; 2200 cents/acre; 35 days`, tagged `beneficial-efficacy-unverified` | `beneficials.ts#beneficialProvenanceId` (236-244); `src/farmbench/catalog/provisional.ts` (846-854) |
| Market lot | Purchasable input lot | `beneficial:lacewing`, `bee_supply`, `base_price 2200 each` | `src/farmbench/catalog/data/products/bee_supply.json` (81-94) |
| Observation | Static profile catalogue | `catalogues.beneficials` with targets, efficacy, cost, persistence, `enablingTool` | `src/farmbench/engine/observe.ts` (321-328) |
| State read | Active releases projected | `activeBeneficialReleaseView` | `beneficials.ts#activeBeneficialReleaseView` (250-279) |

## Trace

- Public surface: `release_beneficials` (`src/farmbench/tools/registry/field-work.ts` 1723) and `scout_field` (698, releases at 993).
- Crop compatibility: `beneficialTargetsCrop('lacewing', crop)` intersects `{soybean_aphid, corn_rootworm}` with `cropRelevantPestIds(crop)` (`beneficials.ts` 310-326). Soybean publishes `soybean_aphid` (`src/farmbench/engine/pests.ts` 363-374); corn publishes `corn_rootworm` (349-361). Both crops are valid hosts.
- No duplicate id: four distinct keys in one literal.

## Findings

None.
