# Verification — tile-drainage farmer

## Documents and source read

- Prompt: `prompts/63-tile-drainage-farmer.md` (full).
- Root: `README.md`, `CHANGELOG.md`; `agent-readiness-v6/README.md`.
- `lat.md/` non-test docs read: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `tool-domains.md`, `land-water.md`, `crops.md`, `weather.md`, `finance.md`, `finance-night.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `environmental-systems.md`, `machinery-labor.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `catalog-domains.md`, `information-programs.md`, `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `community-welfare.md`, `core-primitives.md`, `architecture.md`, `engine-support.md`, `error-model.md`, `validity-evidence.md`.
- Source modules read/traced: `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `tools/tool-codes.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/registry/field-work.ts`, `tools/registry/infrastructure.ts`, `tools/registry/water-operations.ts`, `tools/registry/observability.ts`, `engine/tile-drainage.ts`, `engine/agronomy-field-weather.ts`, `engine/water-operations.ts`, `engine/agronomy.ts`, `engine/soil.ts`, `engine/work-windows.ts`, `engine/infrastructure-assets.ts`, `engine/automation.ts`, `engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`, `engine/crop-operations.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `core/rng.ts`.
- Prior report consulted as lead only, after current-source analysis: `agent-readiness-v4/tile-drainage-farmer/findings-and-fixes.md` (historical).

## Evidence classes

- **source-verified**: registry entries, fallback keys, dispatcher gates, handlers, engine mutations, Night callers, observation fields, invariants and ledger/NAV paths.
- **committed-artifact**: `docs/reference/scripted-year-baseline.json` seed/profit flags and the counterfactual-lens coverage statement in `lat.md/validity-evidence.md`.
- **historical**: v4 finding IDs used only as leads.
- No **runtime-probed** evidence was collected.

## Not run

No `bun test`, full check chain, CLI command, script, runtime probe, fixed-seed dispatcher run, or live model provider was invoked. All stage verdicts derive from source reading; none claims runtime success.

## Concurrent-remediation caveat

A parallel session may have landed parts of the consolidated A1–A16 remediation plan. Findings were re-derived from the working tree at audit time; a finding mapped to a plan action may be closed in live source. Re-check live source before treating any item as open.

## Unresolved checks

- Whether `repair_tile` orders can be activated without the direct tool (no work-order alias was found in current source).
- Whether annual tile/waterway maintenance is charged anywhere outside the unpublished `drainageNightEffects` helper.
- Persona profitability and workable-day deltas: no runtime measurement and no dedicated counterfactual exist; economic verdict remains Not verifiable.
