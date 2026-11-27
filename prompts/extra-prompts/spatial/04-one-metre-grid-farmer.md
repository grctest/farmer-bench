# Prompt: The one-metre-grid farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a 1 m grid allocates rasters, ticks 1460 times and degrades visibly past the mask cap**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Grid truth` — grid geometry, allocation, chunk cadence, gating and the fixed ticks-per-year constant.
- `lat.md/scheduler.md#Coverage encoding and zone commits` — the true cell-mask path, the bounded permille fallback and the cell cap that governs 1 m fields.
- `lat.md/simulation.md` — the four-phase clock that decides how many grid ticks a 365-day season performs.
- `lat.md/architecture.md` — which ruleset allows rasters to be allocated at all.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — which grid, coverage and zone tools are actually exposed to the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the 1 m grid is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent enables a 1 m realism grid, verifies rasters are allocated and advanced once per phase, and pushes coverage until the mask cap forces a visible, logged degradation. It does not chase varieties, trade grain or run livestock — grid truth at 1 m is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether the 1 m grid allocation, ticking and degradation are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see whether a grid exists, its cell size and its ruleset gating before it relies on cell data?
2. **Geometry** — drive `createGridRef` for a 1 m field; do rows, cols and `CHUNK_CELLS` yield the expected raster count?
3. **Allocation** — drive `allocFieldGrid`; are rasters really allocated per layer, or only described as a no-op helper?
4. **Deterministic addressing** — check `cellRngIndex`; are per-cell draws stable across chunk layouts and layer uses?
5. **Tick cadence** — check `gridTickEnabled` and `GRID_TICKS_PER_YEAR`; does a 365-day, four-phase season advance the grid the full 1460 ticks?
6. **Coverage cap** — push a pass past `WORK_ORDER_MASK_CELL_CAP`; does coverage return null with a logged fallback rather than silently claiming full cover?
7. **Visible degradation** — is the cap fallback observable to the agent through state or observation, not only in an internal log?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** coverage returned null for 1 m fields in an earlier audit. Specifically verify:

- `src/farmbench/engine/spatial/grid.ts#createGridRef`, `#cellRngIndex`, `CHUNK_CELLS` — is 1 m geometry actually reachable from a run, with stable per-cell addressing?
- `src/farmbench/engine/spatial/layers.ts#allocFieldGrid` — find its live callers; are rasters allocated on scenario build, or only in tests?
- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled`, `GRID_TICKS_PER_YEAR` — is the grid tick wired into `runTick`, and does the constant equal four phases across 365 days?
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` — does a live tick mutate raster state each phase?
- `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_CELL_CAP` — does exceeding it produce a logged, observable degradation instead of null coverage with no notice?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit LOD coarsening policy, snapshot replay or herd sharding except where a 1 m grid directly changes them. The lens is whether the 1 m grid allocation, ticking and degradation are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/04-one-metre-grid-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
