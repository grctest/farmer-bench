# Verification — aquaculture / fish-pond farmer

## Documents read

- `lat.md/livestock-systems.md`, `lat.md/land-water.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/scheduler.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/14-aquaculture-fish-pond-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/scheduler/work-orders.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/active-domains.ts`, `src/farmbench/engine/state/types.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/catalog/provisional.ts`, `src/farmbench/catalog/data/products/livestock.json`, `src/farmbench/catalog/data/products/manifest.json`.

All cited paths/symbols were verified to exist in the current tree.

## Evidence classes used

- **source-verified** for registry/handler/engine/canonical-tick/invariants/NAV traces and for caller searches establishing unwired or shadow paths.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime/dispatcher probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability for all seven pond tools and exported schema parity under a provider.
- Fixed-seed 365-day build/stock/grow/harvest/sale cycle, restock/second cycle, and terminal invariants.
- Whether the concurrent remediation added catalog-backed fish pricing or removed the shadow night tool.
