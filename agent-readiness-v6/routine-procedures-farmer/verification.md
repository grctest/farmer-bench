# Verification — routine-procedures farmer

## Documents and source read

- Prompt: `prompts/68-routine-procedures-farmer.md` (full).
- Root: `README.md`, `CHANGELOG.md`; `agent-readiness-v6/README.md`.
- `lat.md/` non-test docs read: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `tool-domains.md`, `livestock-systems.md`, `livestock.md`, `community-welfare.md`, `machinery-labor.md`, `compliance-trade.md`, `finance.md`, `scoring.md`, `scheduler.md`, `state-seams.md`, `invariants.md`, `simulation.md`, `validity-evidence.md`, `core-primitives.md`, `architecture.md`, `error-model.md`.
- Source modules read/traced: `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` (+ JSON), `runner/tool-validation.ts`, `runner/dispatcher.ts`, `tools/livestock/livestock.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-depth.ts`, `tools/registry/foundation.ts`, `tools/registry/animal-care.ts`, `tools/registry/workforce.ts`, `tools/registry/labor-training.ts`, `engine/routine-husbandry.ts`, `engine/workforce.ts`, `engine/livestock-health.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-welfare.ts`, `engine/livestock-sale-gate.ts`, `engine/food-safety.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `core/rng.ts`.
- Prior report consulted as lead only, after current-source analysis: `agent-readiness-v4/routine-procedures-farmer/findings-and-fixes.md` (historical).

## Evidence classes

- **source-verified**: registry/action names, alias and skill gates, complication engine, RNG stream, welfare/sale/observation consumers, ledger/NAV and invariants.
- **committed-artifact**: `docs/reference/scripted-year-baseline.json`.
- **historical**: v4 IDs used only as leads.
- No **runtime-probed** evidence.

## Not run

No `bun test`, check chain, CLI, scripts, runtime probes, fixed-seed dispatcher runs, or live providers. No stage verdict claims runtime success.

## Concurrent-remediation caveat

The A1–A16 remediation stream may have changed source after this snapshot; re-check live source before treating any finding as open.

## Unresolved checks

- Whether any live consumer of `husbandryProcedureScore` exists in current source (none found).
- Whether a procedure read tool or follow-up alert exists (none found).
- Persona profitability: not measured; economic verdict remains Not verifiable.
