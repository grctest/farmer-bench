# Stage 1 — Identity and profile

**Stage verdict: Fully functional for the shipped profile (source-verified;
runtime not re-probed), with one Low provenance-label defect (P-02).**

## Audited entity and scenario

- Entity: `predatory_mite` (Predatory mites).
- Profile (source): efficacy `0.25`, `costCentsPerAcre: 2000`,
  `persistenceDays: 28`, `targetPestIds: ['two_spotted_spider_mite']`.
- Probe coordinates (recorded, not executed): seed `predatory-mite-audit-2026`,
  ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Gate trace

| Gate | Evidence | Result |
|---|---|---|
| Profile loaded | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (line 21; `predatory_mite` at 46) | yes — efficacy `0.25`, cost `2000`, persistence `28`, target `two_spotted_spider_mite` |
| Cap constant | `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` (line 60) | `6` |
| Suppression floor | `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (line 63) | `0.4`, exported |
| Input product id | `src/farmbench/engine/beneficials.ts#beneficialInputProductId` (line 69) | `beneficial:predatory_mite` |
| Catalog purchasable row | `src/farmbench/catalog/data/products/bee_supply.json` (line 111) | `beneficial:predatory_mite`, 2,000¢, unit `each`, supplier `coop_standard` |
| Catalogue surfaced from state | `src/farmbench/engine/observe.ts#buildObservation` → `catalogues.beneficials` (line 490) | publishes `id`, `name`, `targetPestIds`, `targetKind`, `efficacy`, `costCentsPerAcre`, `persistenceDays`, `provenanceId`, `provisional`, `enablingTool: 'release_beneficials'`, plus `maxActivePerField: 6` |
| Per-field profile disclosure | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (line 4353) spread into fields by `observe.ts` (line 6153) | `beneficialReleases`, `beneficialCap`, `beneficialEligibility`, `strongestBeneficialRelease` |
| Scouting disclosure | `src/farmbench/tools/registry/field-work.ts#scout_field` (line 1033) | returns `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` |
| Provisional provenance registered | `src/farmbench/catalog/provisional.ts:928`, `src/farmbench/catalog/source-register.ts:1506` | `beneficial-predatory-mite-release-band`, tolerance 25%, unit `fraction; cents/acre; days`, owner `beneficials` |
| Provenance id resolver | `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` (line 233) | `beneficial-predatory-mite-release-band` |
| Target pest exists | `src/farmbench/engine/pests.ts#PEST_PROFILES.two_spotted_spider_mite` (line 368) | insect, `cropIds: ['soybean']`, `maxYieldLossPct: 0.3`, susceptible stages vegetative/flowering/grain_fill |
| Target host crop gate | `src/farmbench/engine/beneficials.ts#beneficialTargetsCrop` (line 448) | allowed on soybean; refused on corn (`gray_leaf_spot` host) |

## The `gray_leaf_spot` mismatch (source-verified)

The prompt states the entity targets `gray_leaf_spot`. That is not what current
source says:

- `BENEFICIAL_PROFILES.predatory_mite.targetPestIds === ['two_spotted_spider_mite']`
  (`src/farmbench/engine/beneficials.ts:49`).
- `PEST_PROFILES.gray_leaf_spot` is a **corn** disease profile
  (`src/farmbench/engine/pests.ts:382`, `cropIds: ['corn', 'corn_early']`).
- `beneficialTargetsCrop('predatory_mite', 'corn')` is `false`, so a
  `predatory_mite` release on a corn field returns `INCOMPATIBLE_BENEFICIAL`
  before any charge.
- The only surviving "gray leaf spot" mention is the source-register metadata
  row `beneficial-predatory-mite-release-band`
  (`src/farmbench/catalog/source-register.ts:1515`, `applicableRange: 'gray
  leaf spot releases on corn, central Iowa'`). That is stale metadata (P-02).

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| `predatory_mite` profile is 0.25 / 2,000¢ / 28d / `two_spotted_spider_mite` | `source-verified` | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` |
| `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` | `source-verified` | `src/farmbench/engine/beneficials.ts:60` |
| `MIN_SUPPRESSION = 0.4` is exported | `source-verified` | `src/farmbench/engine/beneficials.ts:63` |
| Profile is discoverable from observation state | `source-verified` | `src/farmbench/engine/observe.ts#buildObservation` (`catalogues.beneficials`) |
| Profile is discoverable from field projection + scouting | `source-verified` | `observe-alerts.ts#fieldDecisionProjection` (4353); `field-work.ts#scout_field` (1033) |
| Efficacy/cost/persistence has a provisional provenance row | `source-verified` | `provisional.ts:928`; `source-register.ts:1506` |
| Purchasable catalog input row exists at 2,000¢ `each` | `source-verified` | `src/farmbench/catalog/data/products/bee_supply.json:111` |
| Source-register `applicableRange` still names corn / gray leaf spot | `source-verified` | `src/farmbench/catalog/source-register.ts:1515` |
| Target pest is `two_spotted_spider_mite` (soybean) | `source-verified` | `src/farmbench/engine/pests.ts:368` |
| Committed tests pin the spider-mite target and provisional provenance | `committed-artifact` | `tests/unit/engine/beneficial-window.test.ts`, `tests/unit/biofixes-beneficials.test.ts`, `tests/unit/midfixes-rest-beneficials.test.ts` |

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials` (action `release_beneficials`, order 24.6, phase `M/A/E`); reads via `get_observation`, `scout_field` |
| Exact schema | required alternatives `fieldId`/`field_id` and `beneficialId`/`beneficial_id` (`registry.ts:578`); closed root schema; `lotId`/`lot_id` admitted via `COMMON_TOOL_ARG_KEYS`; committed projection in `docs/reference/tools/field-work-14.json` |
| Registration / availability | single `TOOL_REGISTRY` entry (`field-work.ts:1876`), provider-visible (`isAgentAdmitted`), no `available`/`prerequisite`, phase `M/A/E` |
| Handler | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` → `release_beneficials` |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` |
| Scheduler / Night caller | none needed; static profile read by observation/scouting |
| Persisted state / invariants | `FieldState.beneficials: BeneficialRelease[]`; `invariants-extra.ts#assertCropAnimalCareState` (537) |
| Observation / alert | `observe.ts:490` catalogue; `fieldDecisionProjection`; `beneficialExpiryAlerts` |
| Ledger / NAV settlement | stage 2 |
| Evidence class | `source-verified` |

## Notes

- Profile `name` is plural ("Predatory mites"); the prompt's "Predatory mite" is
  cosmetic.
- The 2,000¢ band is per acre; the catalog input row is 2,000¢ per `each`
  (see P-04).
