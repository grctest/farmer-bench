# Verification record — predatory_mite

## Constraints honored

- Design docs read directly: relevant `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search returned no results, so direct reads and `grep` were used.
- Work was source-first against current `src/farmbench`; no prior audit report was used to establish status.
- Not run: `bun test`, full `check` chain, dispatcher probe, any live model provider. Runtime behavior is **not re-probed**; no runtime success is claimed.
- Not modified: `src/`, `tests/`, catalogs, config, `lat.md/`, `plan-prompt/`.

## Symbol existence checks (grep, source-verified)

| Cited symbol / name | Status | Location |
|---|---|---|
| `BENEFICIAL_PROFILES` / `predatory_mite` | present | `engine/beneficials.ts:16-49` |
| `MAX_BENEFICIAL_RELEASES_PER_FIELD` | present (=6) | `engine/beneficials.ts:55` |
| `MIN_SUPPRESSION` | present (=0.4, module-private) | `engine/beneficials.ts:58` |
| `beneficialSuppression` | present | `engine/beneficials.ts:192` |
| `beneficialFieldFactor` | present | `engine/beneficials.ts:135` |
| `cropRelevantBeneficialSuppression` | present in beneficials.ts; **no definition in agronomy.ts** (import at `agronomy.ts:20`, call at 379) | `engine/beneficials.ts:177` — F8 |
| `fieldPestSuppression` | present | `engine/agronomy.ts:368` |
| `fieldPestQuality` | present | `engine/agronomy.ts:464` |
| `pests.ts#PEST_PROFILES` (gray_leaf_spot) | present | `engine/pests.ts:95-249` |
| `release_beneficials` tool | present once, no placeholder | `tools/registry/field-work.ts:1243` |
| `scout_field` tool | present | `tools/registry/field-work.ts:403` |
| `manage_greenhouse action=beneficials` | present (second release path) | `tools/registry/greenhouse.ts:121-176` |
| `TOOL_REGISTRY`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState` | present | `tools/registry.ts:401,541,607,519` |
| `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool` | present | `runner/tool-validation.ts:39`, `tools/registry-types.ts:311`, `runner/dispatcher.ts:805` |
| `runTick`, `buildObservation`, `assertStateInvariants` | present | `engine/tick.ts:80`, `engine/observe.ts:2170`, `engine/state/invariants.ts:98` |
| `uniqueBeneficialReleaseId` | present but **no live caller** | `core/ids.ts:217` — F6 |
| `INCOMPATIBLE_BENEFICIAL` | emitted but **absent** from `TOOL_RESULT_CODES` | `greenhouse.ts:155`, `tool-codes.ts:520-579` — F3 |
| Provisional register entry for predatory_mite | **absent** | `catalog/provisional.ts#PROVISIONAL_REGISTER` — F7 |
| Input-lot check in release path | **absent** | `engine/beneficials.ts:72-131` — F4 |

## Committed artifacts checked (dated evidence only)

- `docs/reference/tools/field-work-18.json`: exported `release_beneficials` schema admits `fieldId`/`field_id`, `beneficialId`/`beneficial_id`/`beneficial`, `action`; `additionalProperties: false`; no `required` group (F9).
- `lat.md/precision-agronomy.md:41`: stale helper attribution (F8).
- `README.md`, `CHANGELOG.md`: published reference-year and remediation context; not entity proof.

## Claims classified

- `source-verified`: identity, registration, schema, availability, handler, ledger, min/floor math, tick, observation, invariants, cap and expiry.
- `committed-artifact`: exported tool schema, lat.md docs, README/CHANGELOG.
- `runtime-probed`: none.
- `historical`: prior remediation notes in CHANGELOG/lat.md, context only.

## Arithmetic sanity (source-derived, not runtime)

- Cost per release = `Math.max(1, round(field.acres * 2000))` cents; 2,000 cents is per acre, not a flat charge.
- `beneficialSuppression` returns `max(0.4, 1 - 0.25) = 0.75`; uncovered pests return 1 and `Math.min` preserves the smaller factor, so settlement uses 0.75.
- `fieldPestQuality` at q = 0.55 gives q' = 1 - 0.45 * 0.75 = 0.6625 (uplift 0.1125).
- `untilDay = min(365, releasedDay + 28)`; effect expires at the year boundary through the `releasedYearIndex` gate.
