# Prompt: The sharded-parity farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the reference/sharded night-close parity harness actually compares two implementations and publishes a trustworthy result**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-realism.md#Parallel determinism and caching` — the single-threaded reference versus sharded close and the shared sorted merge.
- `lat.md/spatial-internals.md#Shards and reference close` — stable shard keys and the reference implementation that defines correct output.
- `lat.md/validity.md#Nightly harness` — the harness that is supposed to publish a nightly parity result.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what a trustworthy parity result is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run the named validity/perf harness `runPerformanceProfile` in `src/farmbench/validity/performance.ts` (and the `scripts/bench/parallel-bench.ts` bench) and read the sync and sharded close on the same synthetic input; there is no worker-count knob on the public tool surface, so do not assume one. Trace who calls each close path and whether either touches run state. The audit is not about whether the farm is broadly profitable; it is about whether the parity comparison is real, trustworthy and correctly published.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — under `--seed 1`, trace which close path a run uses; confirm there is no tool that varies worker count.
2. **Reference close** — capture `nightCloseSync` output and its `hashF32` fingerprint on a synthetic input.
3. **Sharded close** — capture `nightCloseShardedInline` output on the same input; is it bit-identical, not merely within tolerance?
4. **Single shard** — confirm the shard count is caller-selected (`input.shardCount ?? 1`), so a single-shard call would leave a multi-worker parity claim untested.
5. **Caller trace** — find live callers of both paths; are they reached from the runner tick (the opt-in shard-parity notice) or only from bench/validity code?
6. **Cell fingerprint** — compare `hashF32` digests from `referenceNightClose` across the two paths.
7. **Run-state effect** — determine whether either close path mutates canonical run state at all, or is purely a benchmark computation.
8. **Evidence and settlement** — does the harness publish a comparison of two real implementations with a trustworthy verdict, or is parity asserted without evidence?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** both close paths are bench/validity-only apart from the opt-in shard-parity notice, so a multi-worker parity claim may be untested in a default run. Specifically verify:

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline`, `#nightCloseSync` — find their live callers; confirm the sharded path's shard count is caller-selected and that nothing reaches these from the runner except the opt-in shard-parity notice (`src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry`).
- `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose`, `#hashF32` — confirm this is the single authority both paths rely on for output and digest.
- `scripts/bench/parallel-bench.ts` — confirm this is a bench-only surface and identify its callers.
- `src/farmbench/validity/performance.ts` — confirm `runPerformanceProfile` actually computes sync and sharded closes on the same input, compares their values, and records a `grid_night_close` result.
- Compare the two implementations directly on one input and report whether canonical run state is affected at all; drop any worker-count-via-tool or stateHash-across-close-path framing that the source cannot support.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Which published artifact surfaces the parity verdict (the `grid_night_close` sample and its comparison); if the harness publishes only a timing number or the nightly result cannot be trusted as a two-implementation comparison, record that as the central finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit thread-pool throughput tuning, LOD coarsening or marketing except where night-close parity directly changes them. The lens is whether the parity comparison is real, trustworthy and correctly published.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
