# Verification method – Veterinarian (`vet`)

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `farmbench-audit-vet-01` |
| Ruleset | `realism_v1` (the only current mode; `src/farmbench/engine/run-config.ts#resolveRunConfig` l.232-236) |
| Opening scenario | `default home-place farm` – `buildStartingState(loadCatalogBundle())`: starting lease, 10,000,000¢ opening cash, one 60-head layer herd `H-001` at 100 health, no consultation seam, no vet scripts |
| Livestock detail | `individual` (single mode) |
| Horizon | 365 days / 1,460 ticks / one crop year |
| Runtime probe | **Not authorized, not run** |

The seed is recorded as the intended replay coordinate for the reasoning; no run was executed, so it is not evidence by itself.

## Evidence classes

- **source-verified** – read directly in the current source tree during this audit.
- **committed-artifact** – from a committed test, doc, schema dump or changelog entry. Dated evidence; it does not prove today's source behaves the same.
- **runtime-probed** – none. No dispatcher call, test run, check chain or live model provider was executed.
- **historical** – prior reports or changelog claims. The previous report in this folder was read only as history; its Pass verdicts were not carried forward.

## Source read for this audit

Design docs (non-test Markdown directly under `lat.md/`, plus root README/CHANGELOG): `information-programs.md` (Professional consultations), `livestock.md`, `livestock-systems.md` (Disease and health, Nutrition and growth, Routine procedures, Preventive herd health, Advanced reproduction), `community-welfare.md` (Animal care, Counterparty reputation), `scheduler.md`, `simulation.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `README.md`, `CHANGELOG.md`.

Code: `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/consultation.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts` (+ generated JSON), `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/core/rng.ts`, `src/farmbench/engine/livestock/call-vet.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/livestock/livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/engine/routine-husbandry.ts`, `src/farmbench/engine/care.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/livestock-disease.ts`, `src/farmbench/engine/livestock-reportable.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/invariants-livestock.ts`, `src/farmbench/engine/info-network.ts`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/run-config.ts`, `src/farmbench/providers/prompt.ts`.

Committed artifacts consulted as evidence (not run): `tests/unit/entity-readiness/contractors-veterinarian.test.ts`, `tests/unit/engine/consultation.test.ts`, `tests/consultation-alias.test.ts`, `tests/consultation-conflict.test.ts`, `tests/unit/engine/livestock-husbandry-cash.test.ts`, `tests/unit/engine/implementation-gaps-closure-phase5.test.ts`, `src/_astro/src/game/action-catalog.ts`.

## Commands deliberately not run

- `bun test` and every test file above (no execution).
- The full check chain (`bun run check`, typecheck, lint, dependency-cruiser, knip, reference/golden scripts).
- Any live model provider or agent loop.
- Any dispatcher probe (no operator authorization).

## Limits of this audit

- No runtime probe: I can prove source-level defects and impossibilities, but I cannot claim a dispatcher path succeeds or fails in practice.
- VET-102 is a source-derived boundary proof (schema + handler-surface + dispatcher order). The committed alias test bypasses the dispatcher, so it neither confirms nor refutes the finding.
- Economic conclusions are source-derived arithmetic under neutral standing and one fixed seed; they are structural (the advice is state-independent), not a measured season result.
- One seed cannot establish profitability in either direction; no seed was run.

## Adjacent observations (outside the vet scope, not counted)

- In `src/farmbench/engine/consultation.ts#applyNutritionistAdvice` (l.884, l.944) the handler can return `SECOND_OPINION_REQUIRED` and `COPPER_RISK`. Neither literal is registered in `src/farmbench/tools/tool-codes.ts` (only `COPPER_TOXICITY` is), and `src/farmbench/runner/dispatcher.ts` (l.1575-1588) converts an unregistered handler code into a `HARNESS_ERROR`. This is the nutritionist `apply_advice` path, not a vet path, so it is recorded here rather than ranked as a vet finding.
- `CONSULT_REPLY_READY` is mapped to `manage_consultation` in `observe-alerts.ts` (l.4501), so the notice does name an enabling tool in observation even though the notice object itself carries none.
