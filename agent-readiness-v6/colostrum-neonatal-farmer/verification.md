# Verification — colostrum-and-neonatal farmer

## Documents and source read

- Prompt: `prompts/67-colostrum-neonatal-farmer.md` (full).
- Root: `README.md`, `CHANGELOG.md`; `agent-readiness-v6/README.md`.
- `lat.md/` non-test docs read: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `tool-domains.md`, `livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `validity-evidence.md`, `core-primitives.md`, `architecture.md`, `error-model.md`.
- Source modules read/traced: `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/livestock/livestock.ts`, `tools/registry/foundation.ts`, `tools/registry/animal-care.ts`, `tools/livestock/registry-livestock-followups.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/registry/w3-read-tools.ts`, `engine/livestock-nutrition.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-ration.ts`, `engine/livestock-breeding.ts`, `engine/livestock-tick.ts`, `engine/livestock-tick-helpers.ts`, `engine/livestock-health.ts`, `engine/livestock-disease.ts`, `engine/food-safety.ts`, `engine/livestock-sale-gate.ts`, `engine/care.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `engine/state/invariants-extra.ts`.
- Prior report consulted as lead only, after current-source analysis: `agent-readiness-v4/colostrum-neonatal-farmer/findings-and-fixes.md` (historical).

## Evidence classes

- **source-verified**: registry entries/aliases, dispatcher gates, colostrum/mineral/copper/dystocia handlers, Night tick, sale gates, observation, ledger/NAV and invariants.
- **committed-artifact**: `docs/reference/scripted-year-baseline.json`.
- **historical**: v4 IDs used only as leads.
- No **runtime-probed** evidence.

## Not run

No `bun test`, check chain, CLI, scripts, runtime probes, fixed-seed dispatcher runs, or live providers. No stage verdict claims runtime success.

## Concurrent-remediation caveat

The A1–A16 remediation stream may have changed source after this snapshot; re-check live source before treating any finding as open.

## Unresolved checks

- Whether any live caller uses `damSideDystociaRisk` for Night calving (none found in this snapshot).
- Whether a `weanedHead` seam or read-only copper assessment exists in live source (none found).
- Persona profitability: not measured; economic verdict remains Not verifiable.
