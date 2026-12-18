# Stage 2 — Profiles

**Verdict: Fully functional (Low provenance gap).** The agent can discover each beneficial's
target pests, efficacy, cost, persistence and species/crop fit before spending, from one published
authority. The Low gap is that provisional confidence/tolerance is carried as an opaque id, not as
a resolvable read. Not runtime-probed.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks. All rows are **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Exactly one profile authority | `BENEFICIAL_PROFILES` (`beneficials.ts:21-54`) — 4 ids, each `id/name/targetPestIds/efficacy/costCentsPerAcre/persistenceDays` | source-verified | Pass |
| Exposed before spend | `catalogues.beneficials` (`observe.ts:364-371`) publishes all four with the five fields plus `maxActivePerField` and `enablingTool` | source-verified | Pass |
| Crop/species fit discoverable | `beneficialTargetsCrop` (`beneficials.ts:315-322`) is the shared gate; `cropRelevantPestIds` (`:306-310`) derives fit from `PEST_PROFILES.cropIds` | source-verified | Pass |
| Trade-offs published | Efficacy 0.25–0.4, cost 1,800–2,600c/acre, persistence 25–35 days are in the catalogue; catalog input lots priced per-each at the same numbers (`bee_supply.json`) | source-verified | Pass |
| Provenance visible | `beneficialProvenanceId(id)` returned by the release tool (`field-work.ts:1783`), resolves to `beneficial-<id>-release-band` (`beneficials.ts:232-240`) | source-verified | Low (opaque id) |
| No caller-controlled economics | Cost is `field.acres × profile.costCentsPerAcre` (`beneficials.ts:168-171`); no caller price argument exists in the release schema | source-verified | Pass |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | `get_observation` (read), `release_beneficials` required alternatives `fieldId/field_id` + `beneficialId/beneficial_id` (`registry.ts:563-566`); `manage_greenhouse` admits `beneficial`/`beneficialId`/`beneficial_id` (`greenhouse.ts:136-149`). |
| Registration / availability predicate | profile reads are phase `'*'` observation tools; release tools phase `'M/A/E'` with no `available`/`prerequisite` predicate (`field-work.ts:1721-1729`, `greenhouse.ts:40-49`). |
| Handler | `release_beneficials.invoke` validates `isBeneficialId` then reads the lot id (`field-work.ts:1730-1741`); `manage_greenhouse action=beneficials` repeats validation (`greenhouse.ts:142-156`). |
| Engine mutation | none in this stage; profiles are a frozen constant. |
| Scheduler / Night caller | `BENEFICIAL_PROFILES` is consumed by `releaseBeneficials`, `beneficialSuppression`, `beneficialFieldFactor`, `activeBeneficialReleaseView`, `cropRelevantBeneficialSuppression` (`beneficials.ts`) and by `cropRelevantPestIds`. |
| Persisted state / invariants | `BeneficialId = keyof typeof BENEFICIAL_PROFILES` (`beneficials.ts:57`); `isBeneficialId` uses `Object.hasOwn` (`:101-103`); invariants require `isBeneficialId(release.beneficialId)` (`invariants-extra.ts:504-513`). |
| Observation / alert | `catalogues.beneficials` (`observe.ts:363-374`); `scout_field` returns the release view (`field-work.ts:994`). |
| Ledger / NAV settlement | none in this stage; price basis is published as `per_acre` in the release result (`field-work.ts:1779`). |
| Exact source symbols | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `#beneficialProvenanceId`, `#beneficialTargetsCrop`, `#cropRelevantPestIds`, `src/farmbench/engine/pests.ts#PEST_PROFILES`, `src/farmbench/engine/observe.ts#buildObservation`. |

## What source proves

- All four profiles target only insect guilds that exist in `PEST_PROFILES`:
  `soybean_aphid` (soybean), `corn_rootworm` (corn/corn_early), `two_spotted_spider_mite`
  (soybean). Disease profiles (`gray_leaf_spot`, `white_mould`, `potato_late_blight`, …) and
  weed profiles (`waterhemp`, …) have **no** beneficial counterpart. This is the source basis
  for BI-02 (under-cover release dead for typical greenhouse crops).
- Efficacy is strictly below 1 and `MIN_SUPPRESSION = 0.4` is a floor, not a cap: with the
  strongest profile (0.4) the per-pest multiplier is 0.6, so the floor never binds for any
  published profile (BI-05).
- Catalog input products `beneficial:<id>` are listed at per-each prices equal to the per-acre
  release cost (`catalog/data/products/bee_supply.json`), so an optional lot is a small add-on to
  the per-acre cash charge; see BI-01 for its book-value defect.

## Negative / guard checks

- An unknown `beneficialId` is refused `UNKNOWN_PRODUCT` before any state write
  (`field-work.ts:1738-1740`, `beneficials.ts:141-142`).
- A beneficial whose targets do not match the field crop is refused `INCOMPATIBLE_BENEFICIAL`
  before cash posting (`beneficials.ts:145-147`, `greenhouse.ts:150-156`).
- Provenance is tagged in the provisional/source registers (committed design claim in
  `lat.md/precision-agronomy.md:69`); the audit did not re-derive those register rows, and the
  agent-facing id has no resolver tool (Low gap).

## Findings touching this stage

BI-02 (Medium), BI-05 (Low).
