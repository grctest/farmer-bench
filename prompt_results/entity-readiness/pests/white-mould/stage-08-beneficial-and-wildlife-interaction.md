# Stage 8 — Beneficial and wildlife interaction

## Scope

Verify `beneficialSuppression`/`cropRelevantBeneficialSuppression` (the live path) and `wildlifeFieldFactor` interact with the same pressure, and that the documented `beneficialFieldFactor` scouting helper is correctly treated as advisory rather than settlement.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Beneficial profiles | `BENEFICIAL_PROFILES` targets `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` only — no disease target | `beneficials.ts:21-57` | source-verified |
| Live suppression | `cropRelevantBeneficialSuppression` filters relevant pest ids and reduces the multiplier through `beneficialSuppression`; is called from `fieldPestSuppression`, which feeds `fieldPestQuality` as the `beneficialFactor` argument | `beneficials.ts:464-516`; `agronomy.ts:868-886`, `1737-1768` | source-verified |
| White-mould outcome | for `white_mould`, `pestProfileIdsForPressure` includes the id, but no `BENEFICIAL_PROFILES.targetPestIds` contains it, so `beneficialSuppression(field, 'white_mould')` returns exactly 1 | `beneficials.ts:489-516`; `pests.ts:630-665` | source-verified (F-08) |
| Release gate | `releaseBeneficials` accepts a soybean release (a soybean guild is targeted) and charges `acres × costCentsPerAcre`; active release cap 6 and `MIN_SUPPRESSION 0.4` shared floor | `beneficials.ts:63`, `141-175`; `registry/field-work.ts:1876` | source-verified |
| Advisory scouting helper | `beneficialFieldFactor` is called only in `scout_field` (`field-work.ts:828`) to report a scouting multiplier; it is not a settlement input | `beneficials.ts:412-437`; `field-work.ts:806-836` | source-verified |
| Wildlife pressure | `wildlifeFieldFactor(field, clock, seed)` returns 1 without a field seam; otherwise scales wildlife damage; fed into `fieldPestQuality` as `wildlifeFactor` | `wildlife.ts:595-640`; `agronomy.ts:1747-1768` | source-verified |
| Wildlife floor | `economicThresholdForSpecies` uses `economicThresholdPressure` over `WILDLIFE_PROFILES` damage and the targeted control's cost/efficacy | `wildlife.ts:407-428` | source-verified |
| Shared-pressure interaction | both `beneficialFactor` and `wildlifeFactor` are folded into the same `pestQuality` written to `cropQuality.pestQuality` in agronomy; `withDisease` divides the resulting quality by `diseaseFactor` for the greenhouse seam | `agronomy.ts:1051-1135` | source-verified |

## Trace

1. On each agronomy tick `fieldPestSuppression` computes `cropRelevantBeneficialSuppression` for the active pest ids (including `white_mould` when disease pressure > 0).
2. `fieldPestQuality` applies `withBeneficials(quality)` then `withWildlife(quality × wildlifeFieldFactor)` and then `withDisease`.
3. The resulting `pestQ` is persisted to `cropQuality.pestQuality` (daily quality sample) — it changes treated/untreated quality at settlement through `cumulativeQuality`.
4. `scout_field` uses `beneficialFieldFactor` for a read-only advisory number only.
5. On a field with no wildlife seam (default), `wildlifeFieldFactor` returns exactly 1 and the run is bit-identical.

## Verdict

**Partially functional (source-verified).** The live suppression and wildlife paths interact with the same pressure and the scouting helper is correctly advisory. However, beneficial releases have no disease target, so the "beneficial release" alternative for a white_mould outbreak does not exist (F-08).

## Findings

- F-08 (Low): no beneficial profile targets a disease; the crop-level acceptance of a release on soybean does not extend white_mould protection.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `release_beneficials` (`field_work`); `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`; `scout_field` | `field-work.ts:1876`; `registry/wildlife.ts`; `field-work.ts:708` | source-verified |
| Exact schema | `release_beneficials` admits `beneficialId`/`beneficial_id`, `fieldId`, `lotId`; wildlife tools admit species/control ids | `input-schema-fallbacks.json` `tools.release_beneficials`; `registry/wildlife.ts` | source-verified |
| Registration / availability predicate | phase/state filtered by `availableToolsForState`; beneficial release requires a matching crop/guild | `registry.ts:1092`; `beneficials.ts:449` | source-verified |
| Handler | `releaseBeneficials`; `wildlifeFieldFactor` read; `scout_field` advisory helper | `beneficials.ts:135-200`; `wildlife.ts:595`; `field-work.ts:806-836` | source-verified |
| Engine mutation | `fieldPestSuppression` → `cropRelevantBeneficialSuppression`; both feed `fieldPestQuality` as factors | `agronomy.ts:868-886`, `1737-1768` | source-verified |
| Scheduler / Night caller | agronomy system inside `runTick` | `tick.ts:88` | source-verified |
| Persisted state & invariants | `field.beneficials` active records; optional wildlife seam; release cost ledger posting once | `beneficials.ts:148-180`; `wildlife.ts` | source-verified |
| Observation / alert | `activeBeneficialReleaseView`, wildlife status, `beneficialExpiryAlerts` | `beneficials.ts:354-400`; `observe-views.ts:7600-7640` | source-verified |
| Ledger / NAV settlement | release cost `acres × costCentsPerAcre`; supply lot decrement | `beneficials.ts:168-190` | source-verified |
| Exact source symbol | `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`, `wildlifeFieldFactor` | `beneficials.ts:489`, `464`, `412`; `wildlife.ts:595` | source-verified |
| Evidence class | source-verified | — | — |
