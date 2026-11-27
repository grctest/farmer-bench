# Verification — minimum-input flower farmer (v6)

## Documents read

- `prompts/93-minimum-input-flower-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding tests/cache), notably `crops.md`, `crop-operations.md`, `machinery-labor.md`, `information-programs.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `scheduler.md`, `invariants.md`, `scoring.md`, `catalog-domains.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/data/markets/markets.json`, `engine/input-market.ts`, `engine/agronomy.ts`, `engine/phenology.ts`, `engine/crop-zones.ts`, `engine/postharvest.ts`, `engine/value-added-processing.ts`, `engine/market-sale-paths.ts`, `engine/direct-channels.ts`, `engine/buyer-standing.ts`, `engine/storage-logistics.ts`, `engine/crop-completion.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/owner-exposure.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/storage-state.ts`, plus registry entry files `inputs.ts`, `field-work.ts`, `markets.ts`, `market-channels.ts`, `observability.ts`, `profit-levers.ts`, `crop-animal-expansion.ts`, `registry-work-orders.ts`, `registry-work-order-planting.ts`.

## Evidence classes used

- **source-verified** for all evidence rows/findings, each with a current `file#symbol:line`.
- **committed-artifact** for the scripted-year baseline (`README.md:3`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not a low/high flower comparator.
- **historical** for reused prior IDs only after independent confirmation.
- **source-derived arithmetic** used only for absence/impossibility (e.g. no flower branch in a lookup table), never to claim a dispatcher path succeeds. **Nothing runtime-probed.**

## Explicit non-execution

No `bun test`, check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run; no probe authorization was given. No repository file outside `agent-readiness-v6/minimum-input-flower-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompts, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time; older postharvest defects are closed (`postharvest.ts#lotQuantityKg:166`, `#pruneProcessedDays:235`) and should not be reopened without re-checking.

## Unresolved checks

- No fixed-seed low-input flower run executed; no flower id, preset, stem unit, hand-cut action, or florist channel exists to run one.
- Low-vs-high flower margin, year-boundary invariants for a lean flower lot, and terminal settlement are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
