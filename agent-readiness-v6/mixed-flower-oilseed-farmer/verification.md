# Verification — mixed flower + oilseed sunflower farmer (v6)

## Documents read

- `prompts/95-mixed-flower-oilseed-farmer.md` (full).
- All non-test `lat.md/*.md` (excluding tests/cache), notably `crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `land-water.md`, `crop-operations.md`, `machinery-labor.md`, `scheduler.md`, `marketing-channels.md`, `events-markets.md`, `invariants.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `finance.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`.
- `README.md`, `CHANGELOG.md`.
- Current source traced: `tools/registry.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/data/markets/markets.json`, `engine/varieties.ts`, `engine/timing-curves.ts`, `engine/crop-plan.ts`, `engine/field-history.ts`, `engine/crop-quality.ts`, `engine/labor-system.ts`, `engine/scheduler/index.ts`, `engine/worker-performance.ts`, `engine/yield.ts`, `engine/postharvest.ts`, `engine/value-added-processing.ts`, `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`, `engine/specialty-contracts.ts`, `engine/marketing-contracts.ts`, `engine/buyer-standing.ts`, `engine/crop-completion.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/storage-state.ts`, plus registry entry files `observability.ts`, `farm-plan.ts`, `markets.ts`, `market-channels.ts`, `markets-specialty.ts`, `registry-work-order-zones.ts`, `registry-work-order-harvest.ts`, `profit-levers.ts`.

## Evidence classes used

- **source-verified** for all evidence rows/findings, each with a current `file#symbol:line`.
- **committed-artifact** for the scripted-year baseline (`README.md:3`): seed 1 −2,103,118, seed 2 −2,968,792, seed 3 +431,722 cents — whole-farm, not a mixed flower/sunflower comparator.
- **historical** for reused prior IDs after independent confirmation.
- **source-derived arithmetic** used only for absence (e.g. no flower branch in a crop union), never to assert runtime success. **Nothing runtime-probed.**

## Explicit non-execution

No `bun test`, check chain, CLI command, script, fixed-seed dispatcher probe, or live provider was run; no probe authorization was given. No repository file outside `agent-readiness-v6/mixed-flower-oilseed-farmer/` was modified. Source, tests, `lat.md/`, `AGENTS.md`, prompts, the v6 README index and all other folders are untouched.

## Source-snapshot caveat

Findings reflect the working tree at read time; older postharvest defects are closed (`postharvest.ts#lotQuantityKg:166`, `#pruneProcessedDays:235`) and not reopened.

## Unresolved checks

- No fixed-seed mixed run executed; no flower id, namespace, stem unit, or florist channel exists to run one.
- Two-enterprise channel separation, per-enterprise NAV allocation, and paired year-boundary repeatability are unobserved.
- Lint, typecheck and `lat check` were not run per the source-only instruction.
