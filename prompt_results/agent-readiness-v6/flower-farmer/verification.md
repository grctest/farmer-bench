# Verification — flower farmer (v6)

## Documents read

- `prompts/92-flower-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), notably `crops.md`, `crop-operations.md`, `catalog-domains.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `machinery-labor.md`, `weather.md`, `spatial-realism.md`, `spatial-internals.md`, `precision-agronomy.md`, `compliance-trade.md`, `information-programs.md`, `land-water.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `scheduler.md`, `invariants.md`, `scoring.md`, `state-seams.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/data/markets/markets.json`, `engine/varieties.ts`, `engine/transplants.ts`, `engine/phenology.ts`, `engine/crop-zones.ts`, `engine/yield.ts`, `engine/agronomy.ts`, `engine/postharvest.ts`, `engine/value-added-processing.ts`, `engine/market-sale-paths.ts`, `engine/direct-channels.ts`, `engine/buyer-standing.ts`, `engine/food-safety.ts`, `engine/storage-logistics.ts`, `engine/crop-completion.ts`, `engine/harvest.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/storage-state.ts`, plus the registry entry files `inputs.ts`, `field-work.ts`, `greenhouse.ts`, `markets.ts`, `market-channels.ts`, `observability.ts`, `profit-levers.ts`, `crop-animal-expansion.ts`, `registry-work-order-planting.ts`, `registry-work-order-harvest.ts`.
- Prior `agent-readiness-v6/greenhouse-specialty-crop-farmer/` and `agent-readiness-v6/forage-hay-enterprise-farmer/` consulted as format leads only after current-source analysis.

## Evidence classes used

- **source-verified** for every evidence-chain row and finding; each cites a current-tree `file#symbol:line`.
- **committed-artifact** for the published scripted-year baseline (`README.md:3`, `docs/reference/scripted-year-baseline.json`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not flower.
- **historical** for prior finding IDs reused only after independent source confirmation.
- **source-derived arithmetic** used only to establish absence/impossibility (e.g. no cut-count field, no flower branch in a lookup table), never to claim a dispatcher path succeeds. No **runtime-probed** claims.

## Explicit non-execution

No `bun test`, full check chain, CLI command, script, fixed-seed dispatcher probe, or live model provider was run; no operator authorization for a probe was given. No repository file outside `agent-readiness-v6/flower-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompt files, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time. Two defects reported by older audits are **closed** here and should not be reopened without re-checking: postharvest native-unit handling (`postharvest.ts#lotQuantityKg:166`, `#kgToLotUnit:197`) and unbounded processing-day keys (`#pruneProcessedDays:235`, `#POSTHARVEST_MAX_RETAINED_DAY_KEYS:128`).

## Unresolved checks

- No fixed-seed flower run was executed; no flower crop id, stem unit, cooler, florist channel or cut tool exists to run one.
- Persona profitability, year-boundary invariants for a flower stand, and terminal settlement for a flower lot are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
