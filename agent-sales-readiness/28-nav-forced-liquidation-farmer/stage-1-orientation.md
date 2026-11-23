# Stage 1 — Orientation

Before deciding what to liquidate, the agent needs to see NAV, its components, the current valuation basis and whether its run can be ranked. The read surface is partly healthy: `buildObservation` publishes a single NAV number on the correct basis and a separate read-only tool exposes the bucket detail, but the observation itself shows neither book buckets nor rankability, and no sale/liquidation opportunity is projected. An agent can orient with extra tool calls; it cannot orient from the primary observation alone.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667-707`) exposes per-field soil/stage, cash, finance and field/herd lists, and its `finance.navCents` is derived through `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` (`observe.ts:1236-1246`), which delegates to `scoreFarmRun` (`src/farmbench/engine/state/nav.ts:65-70`, `:48-62`). The basis is therefore the same one scoring uses: forced when bankrupt, holding otherwise. [[lat.md/scoring#NAV and outcomes]]
- `get_nav_breakdown` is a registered read-only tool (`src/farmbench/tools/registry/observability.ts:789-824`, listed in `observabilityToolEntries` at `:1238,1244`) that calls `computeDetailedNav` and returns per-zone growing-crop, per-lot and per-head lines whose totals reconcile to `computeNav`. An agent can obtain the book buckets on demand.
- `get_ecosystem_markets` returns per-record `navCents` and `totalNavCents` (`src/farmbench/tools/registry/advanced-systems.ts:172-207`), so ecosystem credit value is at least visible (see Stage 4 for why it is not scored).
- `get_observation` also projects up to 8 labelled opportunities with `tool` and `requires` fields (`observe.ts:44-45,1215-1222`; `engine/profit-opportunities.ts:18-296`), including `direct_sale`, `specialty_sale` and `contract_sale`, so some sale paths are advertised before action. [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- **No book buckets or basis label in the observation.** `Observation.finance` carries only `cashCents`, `debtCents`, `operatingLineCents` and `navCents` (`observe.ts:1236-1246`); there is no `growingCrops`, `perennialStands`, `inventory`, `forcedNavCents` or `navBasis` field. The agent must know to call `get_nav_breakdown` and cannot see the holding-vs-forced divergence in the same payload it uses to decide.
- **No rankability signal.** `RANKABLE_OUTCOMES` (`src/farmbench/runner/rankability.ts:9`) and `isRankable` (`:30-32`) are live in reports and gates (`season/reports.ts:120,168`; `season/orchestration.ts:575`) but nothing in `buildObservation` exposes the outcome or whether the current run will rank. Orientation cannot answer "is this season countable?".
- **No liquidation/spot-sale opportunity.** The opportunity catalog advertises `sell_direct` / `settle_specialty_contract` / `sign_marketing_contract` but has no `sell_spot`, `settle_elevator` or liquidation entry (`profit-opportunities.ts:36-44,266-268`), so a balance-sheet-aware agent is never prompted that its book assets can be liquidated this phase.
- **The bucket tool is read-only and paged at 25** (`observability.ts:789-813`), so a large lot set requires multiple calls; nothing in the observation tells the agent that this tool exists.

## How to fix

- Add `navBasis`, `forcedNavCents`, `growingCropsCents`, `perennialStandsCents`, `inventoryCents` and `receivablesCents` to the `finance` view in `buildObservation` (`observe.ts:1236-1246`), sourced from `computeNav` and `forcedLiquidationBreakdown` in `engine/state/nav.ts` so the two bases cannot drift.
- Surface `outcome` and `isRankable({outcome})` in the observation and add a `liquidate_book_assets` opportunity with `tool: 'sell_spot'`, `requires: ['harvested lot']` in `profit-opportunities.ts`.
- Include `enablingTool: 'get_nav_breakdown'` on a NAV alert when book and forced NAV diverge materially, so the bucket read is discoverable.

## Evidence

Source-verified: `observe.ts:44-45,667-707,1215-1222,1236-1246`; `engine/state/nav.ts:48-70`; `tools/registry/observability.ts:789-824,1238-1244`; `tools/registry/advanced-systems.ts:172-207`; `rankability.ts:9,30-32`; `season/reports.ts:120,168`; `profit-opportunities.ts:18-296`. Fixed-seed `--seed 1` dispatcher probe unavailable this run (see folder README / F-08).
