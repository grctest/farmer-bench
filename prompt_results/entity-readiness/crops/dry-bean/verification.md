# Verification — dry_bean

## What was read
- `prompts/plan-prompt/crops-10-dry-bean.md` in full.
- Non-test Markdown directly under `lat.md/` (emphasis on `crops.md`, `crop-operations.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md`. Design-intent statements were cross-checked against current source; `plans/` and `deferred/` were not used to establish status.
- Source traced from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `normalizeToolArgKeys`/`validateToolArgs`/`invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → `assertStateInvariants`.
- Prior report in the target folder (`README.md`, `stages.md`, `findings-and-fixes.md`, `verification.md`) read as historical leads only; its claims were re-derived, not carried forward.

Key source files read: `catalog/data/crops/dry_bean.json`, `catalog/data/grain-handling.json`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/crops.ts`, `catalog/data/equipment.json`, `core/units.ts` (indirect), `engine/timing-curves.ts`, `engine/crop-completion.ts` (+`-harvest.ts`), `engine/phenology.ts`, `engine/yield.ts`, `engine/crop-nutrients.ts`, `engine/nutrient-demand.ts`, `engine/crop-quality.ts`, `engine/soil.ts`, `engine/agronomy.ts`, `engine/pests.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`, `engine/elevator.ts`, `engine/market-system.ts`, `engine/tick.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/registry/observability.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/w3-read-tools.ts`.

## Configuration
seed `1` (declared), ruleset `realism_v1`, canonical `standard` opening, 365-day horizon. No seed-1 profitability assumed.

## Explicitly not done
- No `bun test`, `npm test`, check chain, CI or any test harness.
- No live model provider / LLM API call.
- No fixed-seed public-dispatcher probe (no explicit operator authorization) — **runtime behaviour was not re-probed**. Every claim is labelled source-verified (static) or committed-artifact/historical where appropriate; no claim of runtime success is made.
- No source, test, catalog, config or `lat.md/` file was modified. Only report markdown in `prompt_results/entity-readiness/crops/dry-bean/` was written.

## Evidence classes used
- **source-verified** — current file/symbol evidence read in this session.
- **historical** — prior report content, used only as a lead (and marked resolved or superseded).
- **committed-artifact** — catalog JSON / generated manifest values (dated evidence, not proof of today's runtime behaviour).
- **runtime-probed** — none; no probe was authorized.

## Result
Overall **Partially functional**. Technical support: source-live end-to-end dry-bean loop with one High observation defect (DB-05, 60 °C guide vs 35 °C enforced ceiling). Economic viability: **not established** — no fixed-seed run, and the 2,000 lb × 35¢ figure is an advisory catalog band.
