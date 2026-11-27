# Prompt: The cell-kernel-close farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the live `closeDayCell` kernel closes `q_day` with product-of-quality sensitivities and a zero-GDD thermal fallback, not the diagnostic helper**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-internals.md#Cell kernels` — the day-close contract: product-of-quality sensitivities and the zero-GDD thermal fallback.
- `lat.md/spatial-realism.md#Grid truth` — raster truth lives in the run-scoped grid world, not in farm state.
- `lat.md/simulation.md` — the four-phase clock that fixes when the Night close runs.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what the per-cell Night close is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Drive seeded days with `bun run farmbench smoke --seed 1`, read `get_grid_status` and `get_field_status` between `end_phase` calls, and use `bun test tests/unit/engine/grid-tick-wiring.test.ts` plus a frozen-March zero-GDD probe as evidence. The audit is not about whether the farm is broadly profitable; it is about whether the live Night close writes `q_day` correctly and observably.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, does the agent see grid geometry, per-cell quality channels and the last closed day before it acts?
2. **Tick accumulation** — do M/A/E/N ticks feed all six channels and the unweighted thermal fallback arrays per cell?
3. **Night close** — trace a real `end_phase`; does the kernel write `q_day` for every dirty cropped cell exactly once?
4. **Sensitivity product** — verify `q_day` is the product of channel means raised to the default sensitivities, not an arithmetic blend.
5. **Zero-GDD fallback** — freeze a March day (no GDD); does `q_day` stay finite via the unweighted thermal sum/count instead of collapsing to zero?
6. **Clean-up** — are running accumulators and tick weights zeroed after the close so the next day cannot double-count?
7. **Live versus diagnostic** — confirm settlement reads the live `q_day` raster, not the diagnostic recomputed from stale tick samples.
8. **Evidence and settlement** — does the closed `q_day` reach zone means, field quality and NAV in a fixed-seed year, or is the whole close cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** night settlement reads a diagnostic while the live raster stays unclosed. Specifically verify:

- `src/farmbench/engine/spatial/kernels.ts#closeDayCell` — is this the function that actually writes `q_day` at Night, and what is its live caller?
- `src/farmbench/engine/spatial/kernels.ts#DEFAULT_SENSITIVITIES` — do the six weights sum to 1 and match the documented product contract?
- `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell` — uses equal `1/6` defaults; find every live caller: is it only a diagnostic, or does settlement read it instead of the closed raster?
- `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks` — does it call the kernel, write `qDay`, zero the accumulators and clear dirty bits?
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` — does a real tick reach the Night close path, including the zero-GDD fallback arrays?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- The `get_grid_status` tool (`src/farmbench/tools/registry/observability.ts`) and `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` must surface `lastNightClosed`, closed per-zone means and the `q_day` checksum to the agent before `end_phase` — otherwise the kernel close is invisible in a seeded run.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or herd systems except where a cell quality close directly changes them. The lens is whether the live `q_day` kernel close is observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/11-cell-kernel-close-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
