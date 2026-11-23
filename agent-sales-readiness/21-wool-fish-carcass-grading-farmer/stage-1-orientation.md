# Stage 1 — Orientation

Before selling, the agent needs to see its sheep, fish and carcass lots with their grade and dressing yield, plus the enabling tools that can change them. The read surface is partly healthy: pond health and harvest readiness are published with an enabling alert, and graded lots are queryable through inventory/NAV tools, but `buildObservation` itself never exposes a lot grade or a dressing-yield figure and fish grade is only knowable after harvest. Dressing yield is not an observable state at all, so the agent cannot perceive the very variable its edge depends on.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) projects aquaculture state: each pond is mapped through `fishPondStatus` into `id`, `fieldId`, `acres`, `fingerlings`, `daysGrowing`, `daysRemaining`, `harvestReady`, `healthPct` (`observe.ts:1121-1136`). A harvest-ready pond emits an alert with `requires: 'harvest_fish_pond'` (`observe.ts:2066-2075`), so the next action is discoverable. [[lat.md/tools#Observations]]
- `get_fish_pond_status` is a live read tool exposing pond status plus the published provisional economics (`src/farmbench/tools/registry/crop-animal-expansion.ts:520-545`), and the lifecycle chain names `build_fish_pond`, `stock_fish_pond`, `get_fish_pond_status`, `harvest_fish_pond` and `sell_fish` as its tool steps (`src/farmbench/engine/lifecycle-chains.ts:327-348`). [[lat.md/livestock-systems]]
- Graded inventory lots are observable: `get_inventory` returns raw inventory (`src/farmbench/tools/registry/observe.ts:333-357`) and `get_nav_breakdown` pages `lotNavLines`, which carries `productId`, `grade`, `quantity` and `valueCents` (`src/farmbench/engine/zone-observability.ts:250-289`; `src/farmbench/tools/registry/observability.ts:789-827`). [[lat.md/tool-catalog#Observation and memory]]
- `visibleProfitOpportunities` publishes `shear_wool` ("Shear and sell wool") and `send_to_processing` as actionable opportunities (`src/farmbench/engine/profit-opportunities.ts:153,163-165`), and `buildObservation` surfaces up to four labelled opportunities ([[lat.md/tools#Observations]]).
- The 4-phase/1460-tick clock and phase gating are real (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`; [[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- **No grade or yield in the core observation.** `buildObservation` has no inventory-lot section (`observe.ts:667` projection; grep for `lot.grade` in `observe.ts` yields none), so a text-only agent must issue separate `get_inventory` / `get_nav_breakdown` calls to discover a wool, fish or carcass grade. There is no `dressingYieldPct` field anywhere in state or observation.
- **Fish grade is not projected before harvest.** `fishPondStatus` (`animal-enterprises.ts:207-225`) returns `healthPct` and `survivalPct` but not `fishGrade(healthPct)`; the grade thresholds `FISH_GRADE_HEALTH_THRESHOLDS` (`:48-51`) are not returned by `get_fish_pond_status` (`crop-animal-expansion.ts:526-542`). The agent sees raw health but not the A/B/C band the sale will pay.
- **Wool/carcass grade is invisible before creation and fixed afterwards.** `shearWool` writes `grade: 'A'` unconditionally (`animal-enterprises.ts:183`) and `process_livestock` likewise (`src/farmbench/tools/registry/animal-care.ts:960`), so there is no grade *choice* to observe even after the fact.
- **Provider-facing schema cannot express pond care.** `manage_fish_pond` has no entry in `src/farmbench/tools/input-schema-fallbacks.json` and `pondId` is not in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:251-373`); generated schemas are closed (`src/farmbench/tools/registry.ts:233-247`), so the health-raising care action is not discoverable/callable from the advertised schema. [[lat.md/tool-domains#Schema fallbacks]]

## How to fix

- Add `lots: [{ lotId, productId, grade, quantity, unit, valueCents }]` and, where present, `projectedGrade`/`dressingYieldPct` to `Observation` (`observe.ts:667`) and populate from `state.inventory` plus `fishGrade(pond.healthPct)`.
- Return `grade` and the A/B/C health thresholds from `get_fish_pond_status` (`crop-animal-expansion.ts:520-545`) so the agent can compare a cared versus uncared pond before harvest.
- Add `pondId` to `COMMON_TOOL_ARG_KEYS` in `input-schema-fallbacks.ts` (or an explicit `manage_fish_pond` entry in `input-schema-fallbacks.json`) so the enabling care tool is callable from the provider-facing surface.
- Surface dressing yield as a per-species/per-lot field rather than a literal inside `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1477-1489`).

## Evidence

Source-verified: `observe.ts:667,1121-1136,2066-2075`; `animal-enterprises.ts:48-51,183,207-225`; `crop-animal-expansion.ts:520-545`; `observe.ts:333` (tools registry); `zone-observability.ts:250-289`; `observability.ts:789-827`; `profit-opportunities.ts:153,163-165`; `lifecycle-chains.ts:327-348`; `input-schema-fallbacks.ts:251-373`; `registry.ts:233-247`; `animal-care.ts:960`. The fixed-seed dispatcher probe did not complete (CLI exited 1 with `Canonical JSON does not allow values of type undefined`); see folder README.
