# Verification record — pumpkin audit

## What was read (source-verified this session)

Design docs (all non-test `lat.md/*.md`, excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current implementation map used: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.

Source files read/grepped (current `src/`, all source-verified): `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/grain-handling.ts`, `catalog/data/crops/pumpkin.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`, `engine/timing-curves.ts`, `engine/bees.ts`, `engine/agronomy.ts`, `engine/agronomy-field-weather.ts`, `engine/phenology.ts`, `engine/yield.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/crop-quality.ts`, `engine/soil-grading.ts`, `engine/soil.ts`, `engine/crop-completion.ts`, `engine/harvest-moisture.ts`, `engine/harvest.ts`, `engine/storage-logistics.ts`, `engine/drying.ts`, `engine/postharvest.ts`, `engine/harvest-logistics.ts`, `engine/market-sale-paths.ts`, `engine/elevator.ts`, `engine/markets.ts`, `engine/direct-channels.ts`, `engine/specialty-contracts.ts`, `engine/market-system.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-sensing-marketing-water.ts`, `engine/state/storage-state.ts`, `engine/weather.ts`, `engine/water-rights.ts`, `engine/tick.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/registry/observability.ts`, `tools/registry/w3-read-tools.ts`, `tools/registry/storage.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/harvest-logistics.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`, `tools/work-order-planning.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`.

## What was verified

- `lat search` was attempted and returned no results (no semantic key); direct `lat`-adjacent reads were used instead. Semantic search was unavailable.
- Every named symbol in prompt §4 was located in current source; callers were searched with content search.
- Registry integrity: `TOOL_REGISTRY` asserts unique names (`tools/registry.ts:432-441`); `providerVisibleTools` (`:519-522`) hides placeholders; `exportToolSchemas` (`:586-645`) projects closed schemas; `availableToolsForState` (`:497-517`) applies phase + state predicates. No duplicate pumpkin registration found.
- Dispatcher validation/normalization/idempotency: `runner/dispatcher.ts#invokeTool` (`:798`), `#invokeToolCore` (`:881`), `validateToolArgs` at `:1169`, `normalizeToolArgKeys` at `:1387`, content-addressed `idempotencyKey` at `:774-797`.

## What was NOT run (explicit)

- No `bun test`, no `lat check` (the audit must not run the full check chain), no dispatcher probes, no live providers, no CLI run, no fixed-seed 365-day settlement. Runtime behaviour is therefore **not re-probed**; no runtime success is claimed anywhere.
- Source-derived arithmetic was used only to establish absences/impossibilities (e.g. produce handling class excludes moisture/storage paths; no pumpkin entry in `REPLANT_TRIGGERS` or `FLOWERING_HEAT_RULES`).

## Prior audits

`agent-readiness*/`, `code-quality*/`, sales and environmental audits were not consulted for status; they are not needed for finding IDs here. Finding IDs in this folder are new (`PF-PUMPKIN-01`…`PF-PUMPKIN-11`).

## Evidence-class summary

| Class | Used for |
|---|---|
| source-verified | All stage evidence matrices, all 11 findings |
| committed-artifact | Published reference seed/profit figures cited only as context, not as proof |
| runtime-probed | None |
| historical | None |

## Deliverable integrity

Only files under `entity-readiness/crops/pumpkin/` were written. No source, test, catalog, config or `lat.md/` file was modified. Sibling entity folders were not touched.
