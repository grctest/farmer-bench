# Verification — input bulk-buyer farmer

## Documents and source read

- Prompt: `prompts/65-input-bulk-buyer-farmer.md` (full).
- Root: `README.md`, `CHANGELOG.md`; `agent-readiness-v6/README.md`.
- `lat.md/` non-test docs read: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `tool-domains.md`, `machinery-labor.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `information-programs.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `validity-evidence.md`, `core-primitives.md`, `architecture.md`, `error-model.md`.
- Source modules read/traced: `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/registry/machinery-logistics.ts`, `tools/registry/inputs.ts`, `tools/registry/markets.ts`, `tools/registry/market-input-read.ts`, `engine/fuel-pricing.ts`, `engine/machinery.ts`, `engine/input-market.ts`, `engine/supply-shocks.ts`, `engine/systems.ts`, `engine/info-network.ts`, `engine/finance/obligations-night.ts`, `engine/finance.ts`, `engine/credit.ts`, `engine/scheduler/capacity.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`, `catalog/data/products/manifest.json`, `catalog/data/supply-shocks/shocks.json`.
- Prior report consulted as lead only, after current-source analysis: `agent-readiness-v4/input-bulk-buyer-farmer/findings-and-fixes.md` (historical).

## Evidence classes

- **source-verified**: registry, schema keys, dispatcher gates, refuel/order handlers, fuel and input pricing paths, shock system gating, payable wall, observation, settlement and invariants.
- **committed-artifact**: catalog JSON and `docs/reference/scripted-year-baseline.json`.
- **historical**: v4 IDs used only as leads.
- No **runtime-probed** evidence.

## Not run

No `bun test`, check chain, CLI, scripts, runtime probes, fixed-seed dispatcher runs, or live providers. No stage verdict claims runtime success.

## Concurrent-remediation caveat

The A1–A16 remediation stream may have changed source after this snapshot; re-check live source before treating any finding as open.

## Unresolved checks

- Whether a reviewed run-config knob already exists in live source to enable standard-ruleset shocks.
- Whether any Night finance slot charges inventory carrying cost (none found in this snapshot).
- Persona profitability: not measured; economic verdict remains Not verifiable.
