# Verification — adaptive strategy-switching farmer

## Documents read

- `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/architecture.md`, `lat.md/scheduler.md`, `lat.md/events-markets.md`, `lat.md/weather.md`, `lat.md/information-programs.md`, `lat.md/land-water.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/crops.md`, `lat.md/runner-scripts.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/season-workflows.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/15-adaptive-strategy-switching-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/active-domains.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/tools/registry/farm-plan.ts`, `src/farmbench/engine/farm-plan.ts`, `src/farmbench/engine/profit-opportunities.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/tools/registry/scheduler.ts`, `src/farmbench/tools/registry/leases.ts`, `src/farmbench/tools/registry/land-auctions.ts`, `src/farmbench/tools/registry/labor.ts`, `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry/intercropping.ts`, `src/farmbench/tools/registry/land-enterprises.ts`, `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/tools/livestock/apiary.ts`, `src/farmbench/engine/bees.ts`, `src/farmbench/engine/run-config.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/nav.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/labor-system.ts`.

All cited paths/symbols were verified to exist in the current tree.

## Evidence classes used

- **source-verified** for domain activation, canonical tick, plan/carry-over, settlement, and invariant traces.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability and provider schema visibility for all pivot/exit tools.
- Fixed-seed 365-day pivot season, second pivot, switch-cost economics, and terminal invariants.
- Whether concurrent remediation wired the species-chore Night pass or changed `retire_enterprise` settlement.
