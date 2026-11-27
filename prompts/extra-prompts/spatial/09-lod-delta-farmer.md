# Prompt: The LOD-delta farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: LOD coarsening is bounded, warned, and keeps dirty-chunk delays replayable**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-internals.md#Level of detail` — memory estimates, the `1 → 5 → 10` coarsening ladder and the non-null downgrade warning.
- `lat.md/spatial-internals.md#Delta encoding` — dirty-chunk detection and deterministic delta serialization for replay.
- `lat.md/spatial-realism.md#Grid truth` — the cadence and gating that LOD coarsening and deltas must respect.
- `lat.md/simulation.md` — the four-phase clock that bounds replayable delays.
- `lat.md/tool-domains.md` — which briefing and grid reads are actually exposed to the agent.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what bounded, warned LOD coarsening is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent sizes a grid past `DEFAULT_MAX_GRID_MB`, verifies coarsening stops at the bounded ladder, checks the downgrade appears in its own briefing, and replays dirty-chunk deltas from a delayed point. It does not chase varieties, trade grain or run livestock — bounded, warned, replayable coarsening is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether LOD coarsening is live, observable and replayable.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see the chosen cellM and any LOD downgrade warning in its morning briefing?
2. **Memory estimate** — drive `estimateGridMB` past `DEFAULT_MAX_GRID_MB`; is the projection correct and bounded?
3. **Bounded coarsening** — drive `decideLOD`; does it only step `1 → 5 → 10`, never coarsen beyond the ladder, and always mark a degraded decision?
4. **Warning reach** — drive `lodBriefingWarning`; is the non-null warning actually embedded in observation, or lost before the agent sees it?
5. **Dirty chunks** — drive `computeDirtyChunks`; are changed chunk ids sorted and complete so a delayed replay knows what changed?
6. **Delta determinism** — drive `encodeDelta`; are bytes sorted and checksummed so coarsened deltas cannot drift between runs?
7. **Round-trip** — restore from the delta; does the coarsened grid replay bit-identically to the pre-delay state?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that LOD coarsening is bounded, warned and replayable, or are the helpers advisory-only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the downgrade warning may never reach the agent and coarsened deltas may drift. Specifically verify:

- `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD`, `#estimateGridMB`, `DEFAULT_MAX_GRID_MB` — find their live callers; are they wired into scenario build or only benches and tests?
- `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning`, `#enforceLOD` — does the warning actually reach `buildObservation` and the morning bulletin?
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta`, `#computeDirtyChunks` — are both used on a live replay path, not just in determinism tests?
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#decodeDelta` — does restoring a coarsened delta match the pre-delay grid exactly?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit thread-pool throughput, snapshot storage schemas or marketing except where LOD coarsening or deltas directly change them. The lens is whether LOD coarsening is live, observable, bounded and replayable.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/09-lod-delta-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
