# 61.2 Profiles
| tool/schema | registration | handler | mutation | Night caller | state | observation | ledger/NAV | file:symbol | evidence | gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `get_observation` catalogue; `release_beneficials` result provenanceId | `release_beneficials` field_work M/A/E order24.6 field-work.ts:1601 | `releaseBeneficials` gate | none (read) | n/a | `BENEFICIAL_PROFILES` | id/targets/efficacy/cost/persistence | price basis per_acre in result | `beneficials.ts#B​ENEFICIAL_PROFILES:24`, `beneficialProvenanceId:221` | source-verified | Pass w/ defect |

Profiles (source-verified): lady_beetle→soybean_aphid .35/1800c/30d; lacewing→soybean_aphid,corn_rootworm .30/2200/35; parasitic_wasp→corn_rootworm .40/2600/25; predatory_mite→gray_leaf_spot .25/2000/28. Published in observation catalogue (observe.ts:318) — species/crop fit discoverable before spending via `beneficialTargetsCrop` logic mirrored in handlers.
Defect N61-1: predatory_mite targets *gray_leaf_spot*, a disease profile (pests.ts:377-391, kind=disease), not an insect/mite prey. Settlement treats it identically (beneficialSuppression by pestId), so a mite release "suppresses" fungal disease. Materially misleading profile.
Trade-off honesty: efficacy is strongest-only (no stacking, beneficials.ts:353-367), persistence 25-35d — both visible in catalogue.
Verdict: **Pass** for discoverability; profile semantics defective (N61-1, Low).
