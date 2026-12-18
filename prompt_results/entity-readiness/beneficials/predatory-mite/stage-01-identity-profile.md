# Stage 1 — Identity and profile

**Verdict: partial.** The profile, the six-release cap and the 0.4 floor exist and are exported,
but the profile's target pest does not match the prompt (or the source register), and the static
profile table is not published by `scout_field` itself.

Context (reasoning only; **no run**): seed `'1'`, ruleset `realism_v1`, opening `standard`,
difficulty `standard`, observability `full`, horizon `365` days. No claim here is
runtime-probed.

## Trace

| Trace element | Detail | Evidence class |
|---|---|---|
| Public tool/schema | `release_beneficials` (`field_work`, order 24.6, phase `M/A/E`); schema is generated from `fallbackArgKeysFor('release_beneficials')` = `action, beneficialId, beneficial_id, fieldId, field_id, lotId, lot_id` plus `COMMON_TOOL_ARG_KEYS`, with required alternatives `fieldId/field_id` and `beneficialId/beneficial_id` (`registry.ts#REQUIRED_TOOL_ARGS`) | source-verified |
| Registration/availability predicate | One entry in `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; no `available` predicate and no `prerequisite`; not a placeholder, so `availableToolsForState` admits it in `M/A/E` for every farm | source-verified |
| Handler | `field-work.ts#fieldWorkToolEntries` invoke at lines 1730–1797 | source-verified |
| Engine mutation | `beneficials.ts#releaseBeneficials` (profile lookup, crop gate, cap, lot, cash, record) | source-verified |
| Scheduler/Night caller | none; immediate action, no work order | source-verified |
| Persisted state/invariants | `FieldState.beneficials?: BeneficialRelease[]` (`field-state.ts`); `invariants-extra.ts#assertCropAnimalCareState` checks active cap, global id uniqueness and `untilDay` bounds; hub call `invariants.ts:141` | source-verified |
| Observation | top-level `Observation.catalogues.beneficials` (profiles + `maxActivePerField`) from `observe.ts:363–374`, placed at `4600–4609`; `FieldObservation.beneficialReleases` at `observe-alerts.ts:3900`; `scout_field` result `beneficialReleases` at `field-work.ts:994` | source-verified |
| Ledger/NAV settlement | release posts `crop_protection` debit / `cash` credit; the profile itself carries no asset | source-verified |

## Identity facts (source-verified)

- `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES.predatory_mite` (lines 46–53):
  `id: 'predatory_mite'`, `name: 'Predatory mites'`, `targetPestIds: ['two_spotted_spider_mite']`,
  `efficacy: 0.25`, `costCentsPerAcre: 2000`, `persistenceDays: 28`.
- `src/farmbench/engine/beneficials.ts#MAX_BENEFICIAL_RELEASES_PER_FIELD` = `6` (line 60).
- `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` = `0.4`, exported (line 63), used only in
  `beneficialFieldFactor` and `beneficialSuppression`.
- `src/farmbench/engine/pests.ts#PEST_PROFILES.two_spotted_spider_mite` (lines 368–381): insect,
  `cropIds: ['soybean']`, `maxYieldLossPct: 0.3`, susceptible stages vegetative/flowering/grain_fill.
- `src/farmbench/engine/pests.ts#PEST_PROFILES.gray_leaf_spot` (lines 382–396): **disease**,
  `cropIds: ['corn', 'corn_early']`, `maxYieldLossPct: 0.18`.
- `src/farmbench/engine/beneficials.ts#cropRelevantPestIds` + `#beneficialTargetsCrop`: a release is
  accepted only when one of the profile's targets has a published profile for the field crop.
  For `predatory_mite` that is soybean only; a corn field returns `INCOMPATIBLE_BENEFICIAL`.
- `src/farmbench/catalog/provisional.ts` row `beneficial-predatory-mite-release-band`
  (“efficacy 0.25; 2000 cents/acre; 28 days”, confidence 25, owner `beneficials`) and
  `src/farmbench/catalog/source-register.ts` row of the same id with
  `applicableRange: 'gray leaf spot releases on corn, central Iowa'`.
- `beneficials.ts#beneficialProvenanceId('predatory_mite')` returns
  `beneficial-predatory-mite-release-band`, which resolves in both registers.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Profile loads with 0.25 / 2,000¢/ac / 28 days | source-verified | `beneficials.ts#BENEFICIAL_PROFILES` |
| Cap is 6 active releases per field | source-verified | `beneficials.ts:60`, `invariants-extra.ts:485–513` |
| Floor is 0.4 and applied with `Math.max` | source-verified | `beneficials.ts:298,378` |
| Target is `two_spotted_spider_mite`, not `gray_leaf_spot` | source-verified | `beneficials.ts:49`, `pests.ts:368,382` |
| Register claims gray leaf spot on corn | source-verified | `source-register.ts:1498–1511` |
| `scout_field` publishes active releases but not the static profile table | source-verified | `field-work.ts:994`; catalogue only at `observe.ts:363–374` |
| `MIN_SUPPRESSION` is not published to the agent | source-verified | no observation/register row references it |
| Release on corn is refused | source-verified (predicate) | `beneficialTargetsCrop` + `PEST_PROFILES.cropIds` |

## Stage assessment

- **Exposed**: yes for the tool (one registry entry, correct phase/domain, no placeholder).
- **Reachable**: yes on soybean; no on corn, i.e. no for the prompt's stated entity.
- **Executed**: yes at the engine level (see stage 2).
- **Effective**: path exists for the spider-mite target (stage 3); none for gray leaf spot.
- **Observable**: profile catalogue and active releases are published; the floor and the
  provisional status are not.

## Findings

- **BEN-01 (Medium)** target mismatch between the profile and its provenance/prompt.
- **BEN-09 (Low)** `MIN_SUPPRESSION` and provenance status are not published.
