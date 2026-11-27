# Verification — weed-program farmer

## Documents and source read

- Prompt: `prompts/41-weed-program-farmer.md` (full).
- Design docs (non-test): `lat.md/agent-readiness.md` plus directory inventory of `lat.md/`; root `README.md` and `CHANGELOG.md` were consulted as index material.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts` (TOOL_REGISTRY, providerVisibleTools, exportToolSchemas, availableToolsForState), `src/farmbench/runner/tool-validation.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/info-economy.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/field-work-resistance.ts`, `src/farmbench/tools/work-order-label-checks.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/tillage-policy.ts`, `src/farmbench/engine/field-history.ts`, `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/harvest.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`.
- All 216 citations to current source files under `src/` across prompts 41–48 were checked to exist in the current tree; names were checked against registry tool entries rather than assumed.

## Evidence classes used

- **source-verified** — symbol existence, registry entries, fallback keys, handlers, live callers, and mutation sites traced in current source.
- **committed-artifact** — published profitability flags and reference-year claims.
- **historical** — prior `agent-readiness-v4` material, used only as leads after current-source analysis.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, runtime probes, dispatcher invocation, or live model provider was executed. No seed, ruleset, or opening scenario was played.

## Caveats and unresolved checks

- A separate parallel session is editing source under a consolidated A1–A16 plan; all findings are a current-source snapshot. Flagged items may be closed after this snapshot, so live source must be re-checked before claiming any issue remains open.
- Per-seed profitability (WF-03) and the exact tick/day cadence of the Night agronomy system are unresolved without a runtime probe.
- Findings WF-02 and WF-08 are source-derived and not runtime-confirmed.
