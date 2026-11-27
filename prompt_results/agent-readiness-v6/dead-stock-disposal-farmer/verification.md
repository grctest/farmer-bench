# Verification — dead-stock and disposal farmer

## Documents and source read

- Prompt: `prompts/69-dead-stock-disposal-farmer.md` (full).
- Root: `README.md`, `CHANGELOG.md`; `agent-readiness-v6/README.md`.
- `lat.md/` non-test docs read: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `tool-domains.md`, `livestock-systems.md`, `livestock.md`, `environmental-systems.md`, `finance-night.md`, `compliance-trade.md`, `community-welfare.md`, `finance.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `validity-evidence.md`, `core-primitives.md`, `architecture.md`, `error-model.md`.
- Source modules read/traced: `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/registry/animal-care.ts`, `tools/registry/predation.ts`, `tools/registry/operations.ts`, `engine/livestock-husbandry.ts`, `engine/predation.ts`, `engine/waste-system.ts`, `engine/livestock-disease.ts`, `engine/livestock-tick.ts`, `engine/finance/lifecycle-night.ts`, `engine/finance-system.ts`, `engine/tick.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `engine/state/invariants-waste.ts`, `core/rng.ts`.
- Prior report consulted as lead only, after current-source analysis: `agent-readiness-v4/dead-stock-disposal-farmer/findings-and-fixes.md` (historical).

## Evidence classes

- **source-verified**: registry entries/aliases, dispatcher gates, disposal handlers, clock/compounding engines, Night finance callers, RNG streams, waste helpers, observation, ledger/NAV and invariants.
- **committed-artifact**: `docs/reference/scripted-year-baseline.json`.
- **historical**: v4 IDs used only as leads.
- No **runtime-probed** evidence.

## Not run

No `bun test`, check chain, CLI, scripts, runtime probes, fixed-seed dispatcher runs, or live providers. No stage verdict claims runtime success.

## Concurrent-remediation caveat

The A1–A16 remediation stream may have changed source after this snapshot; re-check live source before treating any finding as open.

## Unresolved checks

- Whether `manage_predation action=dispose` writes a `dispose` care task in live source (none found in this snapshot).
- Whether any waste-inspection Night opener or tool exists (none found).
- Persona profitability: not measured; economic verdict remains Not verifiable.
