# Stage 1 — Identity and profile

**Verdict: Fully functional (source-verified; runtime not re-probed).**

## Audited entity and scenario

- Entity: `lacewing` (`Green lacewings`).
- Source profile: efficacy `0.3`, `costCentsPerAcre: 2200`,
  `persistenceDays: 35`, `targetPestIds: ['soybean_aphid', 'corn_rootworm']`.
- Probe coordinates (recorded, not executed): seed `lacewing-audit-2026`,
  ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Trace

| Gate | Evidence | Result |
|---|---|---|
| Profile loaded | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (line 21; `lacewing` at line 31) | yes — `lacewing` row present with every required value |
| Cap constant | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (line 60) | `6` |
| Suppression floor | `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (line 63) | `0.4`, exported |
| Input-product id | `src/farmbench/engine/beneficials.ts#beneficialInputProductId` (line 69) | `beneficial:lacewing` |
| Catalogue surfaced | `src/farmbench/engine/observe.ts#buildObservation` → `catalogues.beneficials` (line 490) | publishes `id`, `name`, `targetPestIds`, `targetKind`, `efficacy`, `costCentsPerAcre`, `persistenceDays`, `provenanceId`, `provisional: true`; `maxActivePerField: 6`, `enablingTool: 'release_beneficials'` (lines 501–502) |
| Field-level profile disclosure | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (line 4353) | `beneficialReleases`, `beneficialCap`, `beneficialEligibility`, `strongestBeneficialRelease` |
| Scouting disclosure | `src/farmbench/tools/registry/field-work.ts#scout_field` (line 1033) | returns `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` |
| Provisional provenance registered | `src/farmbench/catalog/provisional.ts` (line 910) and `src/farmbench/catalog/source-register.ts` (lines 1478, 1683) | `beneficial-lacewing-release-band` present, tolerance 25%, unit `fraction; cents/acre; days`, owner `beneficials` |
| Provenance id resolver | `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` (line 233) | returns `beneficial-lacewing-release-band` |
| Purchasable input row | `src/farmbench/catalog/data/products/bee_supply.json` (line 81) | `beneficial:lacewing`, name `Green lacewings (release)`, `2200` cents, unit `each` (note the unit drift, LW-04) |
| Target pests published | `src/farmbench/engine/pests.ts#PEST_PROFILES` (lines 340, 354) | `corn_rootworm` (corn/corn_early, `maxYieldLossPct: 0.25`) and `soybean_aphid` (soybean, `maxYieldLossPct: 0.2`); both insect profiles, non-provisional, with `susceptibleStages` |

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `lacewing` profile is 0.3 / 2,200¢ / 35d / `soybean_aphid` + `corn_rootworm` | `source-verified` | `src/farmbench/engine/beneficials.ts:31` |
| `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `source-verified` | `src/farmbench/engine/beneficials.ts:60` |
| `MIN_SUPPRESSION = 0.4` is exported | `source-verified` | `src/farmbench/engine/beneficials.ts:63` |
| Profile is discoverable from observation state | `source-verified` | `src/farmbench/engine/observe.ts:490` |
| Profile is discoverable from field eligibility | `source-verified` | `src/farmbench/engine/observe-alerts.ts:4357` |
| Efficacy/cost/persistence has a provisional provenance row | `source-verified` | `src/farmbench/catalog/provisional.ts:910`; `src/farmbench/catalog/source-register.ts:1478` |
| Catalogue product row exists for the lot path | `source-verified` | `src/farmbench/catalog/data/products/bee_supply.json:81` |
| A test covers the provisional provenance for lacewing | `committed-artifact` | `tests/unit/midfixes-rest-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | static profile read via `get_observation` catalogue and field eligibility projection; `release_beneficials` acts on it (stage 2) |
| Exact schema | n/a (profile is static catalogue data) |
| Registration / availability | `TOOL_REGISTRY` (`field-work.ts`, order 24.6) provides the action; the catalogue is published on every `buildObservation` |
| Handler | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` / `#beneficialProvenanceId` |
| Engine mutation | none (static) |
| Scheduler / Night caller | none needed |
| Persisted state / invariants | `FieldState.beneficials`; `invariants-extra.ts:537` |
| Observation / alert | `observe.ts:490` catalogue; `fieldDecisionProjection`; `beneficialExpiryAlerts` |
| Ledger / NAV settlement | n/a for identity; settlement in stage 2 |
| Evidence class | `source-verified` |

## Notes

- The summary description "0.3 efficacy, 2,200¢ release, 35 days" matches the
  per-acre band, but the catalog input lot is priced `2200` per `each`. Recorded
  as LW-04.
- `targetKind` is `'pest'` for every published profile
  (`beneficials.ts#beneficialTargetKind`); no disease-targeted beneficial is
  published.
