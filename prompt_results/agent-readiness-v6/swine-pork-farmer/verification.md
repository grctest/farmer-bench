# Verification — swine/pork farmer

## Documents read

- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/crop-operations.md`, `lat.md/environmental-systems.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/13-swine-pork-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/livestock/livestock.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, `src/farmbench/tools/livestock/registry-livestock-followups.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-growth.ts`, `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/livestock.ts`, `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-detail-tick.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-health.ts`, `src/farmbench/engine/livestock-disease.ts`, `src/farmbench/engine/routine-husbandry.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/housing.ts`, `src/farmbench/engine/housing-grazing.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-processing.ts`, `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/engine/market-sale-paths.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants-livestock.ts`.

All cited paths/symbols were verified to exist in the current tree.

## Evidence classes used

- **source-verified** for registry/handler/engine/Night/ledger/NAV traces and for caller searches establishing published-only helpers.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability for all aliases and exported schema parity under a provider.
- Fixed-seed 365-day grow-out, processor-weight timing, second-cycle behavior, and terminal invariants.
- Whether concurrent remediation wired the FCR helper into a live growth consumer.
