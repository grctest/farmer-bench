# Deer pressure — verification record (re-run 2026-11-28)

## What was verified

- Direct reads at HEAD `b22a8a34` of `src/farmbench/engine/wildlife.ts`, `pests.ts` (`economicThresholdPressure`), `agronomy.ts` (`fieldPestQuality`, `wildlifeFieldFactor` call), `tick.ts` (`runTick`), `observe.ts`, `state/field-state.ts`, `tools/registry/wildlife.ts`, `tools/registry.ts` (`TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `exportToolSchemas`), `tools/registry-types.ts` (`normalizeToolArgKeys`), `tools/input-schema-fallbacks.ts` + `.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, and `lat.md/precision-agronomy.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/remediation-state.md`, `README.md`, `CHANGELOG.md`.
- Exact symbol/line citations in all eight stage documents, including the per-species arithmetic for the two published thresholds (0.053 vs 0.024/0.067 for `deer`).
- Git history for the wildlife tool registry and the payback-flag commit (`d65e9624`, 2026-11-28).
- Schema key membership for `enforcePayback` in both `input-schema-fallbacks.json` (`tools` and `all`) and `CROSSFIX_HANDLER_ARG_KEYS`.

## What was NOT verified

- No `bun test`, no `lat check`, no full check chain, no public-dispatcher invocation, no live model provider, no fixed-seed 365-day run.
- No runtime proof that a scout or install succeeds through the dispatcher; no runtime proof of tick/year-boundary persistence.
- Prior audit folders were not consulted for current status; they are **historical** only.

## Evidence classification

| Class | Used for |
|---|---|
| source-verified | All stage claims, values, line numbers and the schema-membership check (direct reads, 2026-11-28) |
| committed-artifact | Commit `d65e9624` (2026-11-28) as dated evidence of the payback-flag change; not proof of today's runtime behavior |
| runtime-probed | None |
| historical | Pre-existing `prompt_results/entity-readiness/**` files, deliberately not used for status |

## Verdict reconciliation

Overall **Partially functional**: the technical loop is source-verified present (`repellent`/`deer_fence` target `deer`; damage reaches persisted `pestQuality`; tools and alerts are registered once), but prompt constants/formula are stale, the two published thresholds diverge, the payback gate is advisory by default, and the new enforcement flag is blocked by both schemas. Economics and persistence were not runtime-established, so no profitability claim is made.
