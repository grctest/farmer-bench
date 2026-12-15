# Prompt: The cell-weather farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the live per-cell weather path (`cellDelta` feeding `cellWeatherInputs`) drives grid-tick water, thermal and hail state**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/weather.md#Field weather` — hail swaths, drift exposure and per-cell weather inputs as the docs describe them.
- `lat.md/spatial-realism.md#Grid truth` — the raster cadence and realism gating that carry per-cell weather into the world.
- `lat.md/spatial-internals.md#Cell kernels` — the water, thermal and hail kernels that consume per-cell values.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the live per-cell weather path is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Under a `realism_v1` run (the only ruleset; the grid tick runs when a field carries a grid ref and zones), drive field operations through the tools and read the grid-tick diagnostics from a small `bun` probe that imports the named symbols; compare two calls at the same seed/day for determinism and trace which delta values actually reach the water, thermal and hail layers. The audit is not about whether the farm is broadly profitable; it is about whether the live per-cell weather path is real, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under realism, does the agent see grid weather state and any LOD downgrade notice before it acts?
2. **Seeded cell delta** — drive `cellDelta` twice at the same `--seed 1` and day; are the precip/temp/hail deltas identical?
3. **Live tick wiring** — confirm `updateDirtyChunks` calls `cellDelta` inline on dirty chunks and writes its values into moisture and the running-day channels.
4. **Thermal and hail** — confirm the temp delta feeds the GDD/thermal quality and the swath value debits physical quality.
5. **Hail swath** — drive `hailSwathForDay`; is the seeded swath a contiguous band that actually reaches physical quality?
6. **Helper wiring** — find live callers of `cellWeatherInputs`; it is consumed by the tick, so verify that wiring and check whether any other exported weather helper is only built in docs/tests.
7. **Crop and spray outcome** — do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have any consumer at all?
8. **Evidence and settlement** — does the probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a doc/helper may describe per-cell weather that never reaches crop or spray outcomes — verify which values actually reach them and whether `driftExposure01` is priced. Specifically verify:

- `src/farmbench/engine/spatial/weather-field.ts#cellDelta` — find its live callers; confirm the inline delta computed in the tick is the weather that actually reaches water and thermal state.
- `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` — find its live callers; confirm the tick consumes it and record any remaining unwired helper as a finding.
- `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` — confirm the delta values are written to `moistureMm`, the running-day channels and the thermal/GDD accumulators, not merely computed.
- `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` — confirm the swath value is applied to per-cell physical quality in the live tick.
- Search for any consumer of `driftExposure01`; if none prices a spray outcome, record that as an advisory-only field. Do not repeat the false claim that convective rain correlation creates field-local storms.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Which specific state surfaces the live per-cell effect (`GridFieldStats.qDayByZone`, `nutrientQByZone`, and the `GRID_LOD_DOWNGRADE` notice); if no read exposes these deltas or their outcomes to the agent, record that as an observability finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit climate-regime catalogs, work-window flags or marketing except where per-cell weather directly changes them, and do not treat the grid as available for a field without a grid ref and zones. The lens is whether the live per-cell weather path is real, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/03-cell-weather-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
