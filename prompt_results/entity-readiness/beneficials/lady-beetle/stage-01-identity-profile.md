# Stage 1 — Identity and profile

**Verdict: Fully functional (source-verified; runtime not re-probed).**

## Audited entity and scenario

- Entity: `lady_beetle` (Lady beetles).
- Profile (source): efficacy `0.35`, `costCentsPerAcre: 1800`, `persistenceDays: 30`, `targetPestIds: ['soybean_aphid']`.
- Probe coordinates (recorded, not executed): seed `lady-beetle-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Trace

| Gate | Evidence | Result |
|---|---|---|
| Profile loaded | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (line 21) | yes — `lady_beetle` row present with every required value |
| Cap constant | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (line 60) | `6` |
| Suppression floor | `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (line 63) | `0.4`, exported |
| Input-product id | `src/farmbench/engine/beneficials.ts#beneficialInputProductId` (line 69) | `beneficial:lady_beetle` |
| Catalogue surfaced | `src/farmbench/engine/observe.ts#buildObservation` → `catalogues.beneficials` (line 490) | publishes `id`, `name`, `targetPestIds`, `targetKind`, `efficacy`, `costCentsPerAcre`, `persistenceDays`, `provenanceId`, `provisional`, `enablingTool: 'release_beneficials'`, `maxActivePerField: 6` |
| Field-level profile disclosure | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (line 4353) | `beneficialReleases`, `beneficialCap`, `beneficialEligibility`, `strongestBeneficialRelease` |
| Scouting disclosure | `src/farmbench/tools/registry/field-work.ts#scout_field` (line 1033) | returns `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` |
| Provisional provenance registered | `src/farmbench/catalog/provisional.ts` (line 901) and `src/farmbench/catalog/source-register.ts` (lines 1464, 1678) | `beneficial-lady-beetle-release-band` present, tolerance 25%, unit `fraction; cents/acre; days`, owner `beneficials` |
| Provenance id resolver | `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` (line 233) | returns `beneficial-lady-beetle-release-band` |
| Pest target exists | `src/farmbench/engine/pests.ts#PEST_PROFILES.soybean_aphid` (line 354) | non-provisional insect profile, `cropIds: ['soybean']`, `maxYieldLossPct: 0.2`, `susceptibleStages: ['vegetative','flowering']` |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `lady_beetle` profile is 0.35 / 1,800¢ / 30d / `soybean_aphid` | `source-verified` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` |
| `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `source-verified` | `src/farmbench/engine/beneficials.ts:60` |
| `MIN_SUPPRESSION = 0.4` is exported | `source-verified` | `src/farmbench/engine/beneficials.ts:63` |
| Profile is discoverable from observation state | `source-verified` | `src/farmbench/engine/observe.ts#buildObservation` (catalogues.beneficials) |
| Profile is discoverable from scouting eligibility | `source-verified` | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
| Efficacy/cost/persistence has a provisional provenance row | `source-verified` | `src/farmbench/catalog/provisional.ts:901`; `src/farmbench/catalog/source-register.ts:1464` |
| Committed open-input row exists at 1,800¢ `each` | `source-verified` | `src/farmbench/catalog/data/products/bee_supply.json:66` |
| Test asserts one catalog row per beneficial | `committed-artifact` | `tests/apiary-economics.test.ts` ("every beneficial profile has a catalog-priced purchasable row") |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` (action `release_beneficials`, order 24.6, phase `M/A/E`); reads via `get_observation` and `scout_field` |
| Exact schema | required alternatives `fieldId`/`field_id` and `beneficialId`/`beneficial_id` (`registry.ts:578`); closed `additionalProperties: false`; `lotId`/`lot_id` admitted via `COMMON_TOOL_ARG_KEYS` |
| Registration / availability | `TOOL_REGISTRY` (unique), `providerVisibleTools` admitted, `availableToolsForState` has no domain prerequisite and normalises `M/A/E` |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`release_beneficials` at line 1876) |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (line 129) |
| Scheduler / Night caller | none; the profile is static, identity is read by observation/scouting |
| Persisted state / invariants | `FieldState.beneficials: BeneficialRelease[]`; `invariants-extra.ts:537` |
| Observation / alert | `observe.ts:490` catalogue; `fieldDecisionProjection` (line 4353); `beneficialExpiryAlerts` |
| Ledger / NAV settlement | covered in stage 2 |
| Evidence class | `source-verified` |

## Notes

- The profile uses `name: 'Lady beetles'` (plural); the prompt says "Lady beetle". Cosmetic only.
- The summary description "0.35 efficacy, 1,800¢ release, 30 days" is accurate for the per-acre cost band, but the catalog input row is priced in `each` units (see Low L-02 in `findings-and-fixes.md`).
- `get_observation` is the discovery surface for the static catalogue; `scout_field` returns active-release state and field eligibility comes from the observation field projection.

