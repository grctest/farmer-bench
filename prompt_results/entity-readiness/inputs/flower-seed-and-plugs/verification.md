# Verification — Flower seed and plug SKUs

## Method

Source-first re-run against current `src/` and `lat.md/`, as required by the prompt. Design docs were read first; findings were re-derived from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Every named helper was checked for a live caller. Prior audit packs were used only to preserve finding IDs and suggest probes. No semantic-search API key was required; direct reads and `lat locate` were used.

## Persona and evidence record

- **Fixed seed:** 1 (published regression seed; not re-probed this run)
- **Ruleset:** standard (default whole-field)
- **Opening scenario:** catalog opening state, yearIndex 0, day 1 (engine/clock.ts:77)
- **Horizon:** 365 days / 1 season; second season considered by source traversal only
- **Runtime:** NOT re-probed (no bun test, no check chain, no live provider, no dispatcher probe without operator authorization)
- **Evidence classes:** source-verified — direct read of current src/ on this re-run; committed-artifact — dated evidence, not proof of today behavior; runtime-probed — a dispatcher run was executed; historical — prior audit claim, re-derived here.

## Stage verdicts

- `identity-catalog-discovery` — Identity, catalog and discovery: Partially functional
- `seed-populations-planting-rates` — Seed populations and planting rates: Partially functional
- `ordering-quote-lead-deposit` — Ordering, quote, lead time and deposit: Fully functional
- `inventory-delivery-lot-creation` — Inventory, delivery and lot creation: Fully functional
- `planting-identity-no-cross-crop-alias` — Planting identity: no cross-crop alias: Fully functional
- `seed-expense-enterprise-budget` — Seed expense and enterprise budget: Fully functional
- `saved-seed-and-relicensing` — Saved seed and relicensing: Partially functional
- `observation-and-enabling-tool` — Observation and enabling tool: Fully functional
- `failure-modes-and-recovery` — Failure modes and recovery: Fully functional
- `profit-invariants-repeatability` — Profit, invariants and repeatability: Partially functional

## Checks performed

- Catalog row and field symbols: direct file reads (parcels.json, LandParcelState, FieldState, scoring.ts, lease-engine.ts, parcel-transfers.ts).
- Every helper named in the prompt was searched for a production caller; dead/advisory claims were re-graded against current source.
- Now-fixed items were promoted out of the open findings list; only gaps that still reproduce remain.
- Evidence labels are attached to every material claim; no runtime success is asserted.

## Checks not performed

- No `bun test`, full `check` chain, live model provider or fixed-seed public-dispatcher probe was executed. Runtime behavior is therefore marked **not re-probed**; a committed reference artifact is dated evidence only.

## Deliverable scope

Only this `prompt_results/entity-readiness/...` folder was rewritten. Source, tests, configuration, `lat.md/`, prompts and golden/reference artifacts were left untouched.

## Renewal verification

Renewed 2026-11-30 from direct source reads only: `src/farmbench/catalog/crops.ts`, `src/farmbench/catalog/economics.ts`, `src/farmbench/catalog/products.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/catalog/seed-populations.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/input-market.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/varieties.ts`, `src/farmbench/engine/weather.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry.ts`. Exact symbol/caller checks are listed in `findings-and-fixes.md`; 1 prior finding(s) resolved, 5 remain open. No live model provider, `bun test`, full check chain, or fixed-seed dispatcher run was performed; prior result folders were used as historical leads only.
