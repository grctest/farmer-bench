# Prompt: The zone-strip-geometry farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: uneven zone acreage maps to proportional cell strips with correct headland exclusion and zero-row neutrality**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Field zones` — zone acreage and shape constraints that decide correct strip weighting.
- `lat.md/spatial-internals.md#Cell addressing and hashing` — how row/column cell indices are addressed and hashed.
- `lat.md/engine-support.md#Zones and spatial readers` — how zone strips feed spatial readers and rollups.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what zone-to-strip geometry is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Configure fields with deliberately uneven zone acreage under `bun run farmbench smoke --seed 1`, inspect strip coverage through `get_grid_status`, and use `bun test tests/unit/engine/crop-zones.test.ts` plus `bun test tests/unit/engine/grid-tick-wiring.test.ts` as probes. The audit is not about whether the farm is broadly profitable; it is about whether zone acreage becomes correct, non-overlapping cell strips that roll up honestly.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see each zone's acres, grid dimensions and strip row ranges before it acts?
2. **Proportional mapping** — with zones of 70/30 acres, do strip row counts track the acreage shares rather than splitting cells evenly?
3. **Last-zone remainder** — does the final zone take the leftover rows so no cell is dropped or duplicated?
4. **Headland exclusion** — when zone acres total less than field acres, are the leftover rows excluded from every strip and never double-counted?
5. **Zero-row neutrality** — squeeze one zone to a tiny share; does it contribute zero cells and stay neutral in rollups instead of crashing or skewing?
6. **Cell addressing** — verify strip row/column ranges index the correct `row * cols + col` cells and the layer hash covers them.
7. **Live caller** — find the live caller of the strip builder; do Night close and zone means actually consume these strips?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that geometry is correct, or is it only asserted in tests?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** a squeezed zone yields zero rows and silently drops from rollups, or headland rows are double-counted. Specifically verify:

- `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` — are rows acres-proportional, is the last zone the remainder, are leftover rows headland, and is a zero-row zone `[]`? Find its live caller.
- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` — does it walk strip rows/cols into cell indices and cache the zone index list by zone signature?
- `src/farmbench/engine/spatial/grid.ts#hashCells` — is the strip-indexed raster actually hashed by this function when grid-tick commits a zone pass?
- `src/farmbench/engine/spatial/layers.ts#zoneMean` — do empty strips default neutrally so a squeezed zone cannot skew the field mean?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup` — are empty cell lists neutral in the zone/field means?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The `get_grid_status` tool (`src/farmbench/tools/registry/observability.ts`) must surface per-zone strip row ranges, covered-cell counts and headland exclusions to the agent before `end_phase` — otherwise mis-weighted geometry is invisible in a seeded run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit LOD coarsening, sharded parity or delta codecs except where strip geometry directly changes them. The lens is whether zone-to-strip geometry is proportional, headland-safe and observable.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/12-zone-strip-geometry-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
