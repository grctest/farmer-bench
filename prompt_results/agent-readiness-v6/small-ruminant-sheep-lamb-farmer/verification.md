# Verification — small-ruminant sheep/lamb farmer

## Documents read

- `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/crops.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- Root `README.md`, `CHANGELOG.md`, `agent-readiness-v6/README.md`
- `prompts/12-small-ruminant-sheep-lamb-farmer.md` (full)

## Source modules read or symbol-inspected

`src/farmbench/tools/registry.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/routine-husbandry.ts`, `src/farmbench/engine/herd-work.ts`, `src/farmbench/engine/animal-enterprises.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/care.ts`, `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/housing-grazing.ts`, `src/farmbench/engine/housing.ts`, `src/farmbench/engine/predation.ts`, `src/farmbench/engine/food-safety.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/livestock-reserves.ts`, `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/state/invariants-livestock.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`, `src/farmbench/tools/livestock/registry-livestock-parasites.ts`, `src/farmbench/tools/registry/animal-care.ts`, `src/farmbench/tools/registry/species-husbandry.ts`, `src/farmbench/tools/registry/herd-work.ts`, `src/farmbench/tools/registry/predation.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts`.

All cited paths/symbols were verified to exist in the current tree.

## Evidence classes used

- **source-verified** for registry/handler/engine/Night/observation/ledger/NAV traces.
- **committed-artifact** for current `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- No **runtime-probed** evidence. No tests, check chain, CLI commands, scripts, runtime probes, or live providers were run.

## Caveat

Source snapshot only. A parallel A1–A16 remediation stream may have edited source after this audit; no change was assumed landed and no source was edited here.

## Unresolved checks

- Dispatcher reachability across all sheep tools and exported schema parity.
- Fixed-seed 365-day shear/lamb/sale cycles, margin, and terminal invariants.
- Whether concurrent remediation wired the species-chore Night pass or changed the shear relief stamp.
