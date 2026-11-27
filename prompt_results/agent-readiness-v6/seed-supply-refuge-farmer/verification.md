# Verification — seed-supply and refuge farmer

## Documents and source read

- Prompt: `prompts/64-seed-supply-refuge-farmer.md` (full).
- Root: `README.md`, `CHANGELOG.md`; `agent-readiness-v6/README.md`.
- `lat.md/` non-test docs read: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `tool-domains.md`, `machinery-labor.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `catalog-domains.md`, `finance.md`, `finance-night.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `information-programs.md`, `validity-evidence.md`, `core-primitives.md`, `architecture.md`, `error-model.md`, `engine-support.md`.
- Source modules read/traced: `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry/market-input-read.ts`, `tools/registry-work-order-planting.ts`, `tools/registry-work-order-activation.ts`, `tools/registry-work-orders.ts`, `engine/input-market.ts`, `engine/supply-shocks.ts`, `engine/specialty-contracts.ts`, `engine/systems.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `catalog/seed-populations.ts`, `catalog/data/products/manifest.json`, `catalog/data/supply-shocks/shocks.json`.
- Prior report consulted as lead only, after current-source analysis: `agent-readiness-v4/seed-supply-refuge-farmer/findings-and-fixes.md` (historical).

## Evidence classes

- **source-verified**: registry entries, aliases, dispatcher gates, order/delivery/refuge/stewardship handlers, planting and activation paths, observation and invariants.
- **committed-artifact**: catalog JSON and `docs/reference/scripted-year-baseline.json`.
- **historical**: v4 IDs used only as leads.
- No **runtime-probed** evidence.

## Not run

No `bun test`, check chain, CLI, scripts, runtime probes, fixed-seed dispatcher runs, or live providers. No stage verdict claims runtime success.

## Concurrent-remediation caveat

The A1–A16 remediation stream may have changed source after this snapshot; re-check live source before treating any finding as open.

## Unresolved checks

- Whether any signed contract can carry a `refuge_record` document through a public tool (none was found in current source).
- Whether an activation path exists that consumes held seed without the planting creator gate (none found).
- Persona profitability: not measured; economic verdict remains Not verifiable.
