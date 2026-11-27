# Code-quality prompt: The hot-path profiler

You are improving FarmBench's runtime efficiency by profiling and optimizing its hot paths — tick advancement, rollup caches, observation building, and canonical hashing — while proving the output stays bit-identical. The purpose is to keep long-horizon and multi-attempt runs practical without trading away the determinism and comparability the benchmark depends on.

> **ANALYSIS ONLY — READ-ONLY AUDIT (no code changes yet).** This prompt is a documentation/audit task in the style of the `environmental-prompts` → `prompt_results/agent-environmental-readiness-v2/` deliverables. READ the design docs and source, verify claims against the actual code, and WRITE analysis documents into `prompt_results/code-quality-v2/<focus>/`. You must NOT edit, create, rename, or delete any source file, test, config, `lat.md/`, `README.md`, `CONTRIBUTING.md`, or generated file — not one line. Every instruction below that says "apply", "edit", "rewrite", "fix", "extract", "rename", "add a comment/backlink/test", or "enrich" must be interpreted as: **describe the exact proposed change in `findings-and-fixes.md`** (file, symbol, concrete fix, and evidence) so it can be implemented later. You MAY run read-only commands (`lat check`, `bun run check`, tests, CLI probes, benchmarks, greps, hashes) to gather evidence, but never modify the repository to make a check pass. Actual programming of any changes is a separate, explicit follow-up request from the operator.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/design-decisions.md#Resource discipline` — bounded caches, grid LOD, retention limits, and the bounded prefix cache.
- `lat.md/simulation.md#Tick ordering`, `lat.md/spatial-internals.md` — the per-tick and per-grid work that dominates runtime.
- `lat.md/testing.md#Determinism and parallelism` — parallel parity and cache-invalidation tests that an optimization must keep green.
- `lat.md/validity.md#Calibration and performance` — the published performance budgets the benchmarks back.

From these documents first, learn which caches and budgets already exist so optimization tightens an existing design instead of introducing an uncontrolled new one.

## 2. Adopt the role

Adopt the perspective of a performance engineer who treats determinism as a hard constraint. Profile before changing anything, optimize only measured hot spots, and prove with repeated fixed-seed runs and golden hashes that results are unchanged. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization — use the deterministic drivers and the bench harnesses.

## 3. Trace the performance loop

For each hot path, measure, change, and verify equivalence:

1. **Profile** — use `bun run bench:tick` and the scripts in `scripts/bench/` to identify the dominant cost in tick, rollup, observation, and hashing paths.
2. **Form a hypothesis** — state exactly which allocation, serialization, or redundant computation will be removed and why it does not change values or ordering.
3. **Optimize conservatively** — reuse bounded caches, avoid repeated serialization, and keep loop and object-key order fixed; do not introduce concurrency that changes commit order.
4. **Prove equivalence** — compare canonical hashes, dated occurrences, golden fixtures, and parallel-parity results before and after at the same seed.
5. **Bound resources** — confirm any cache or grid change still respects LOD and memory caps and does not grow without limit.
6. **Validation** — run `bun run bench:tick`, `bun run check`, golden and determinism tests, and `bun run reference:check`.

## 4. Verify reality against intent in the codebase

Check the real hot paths and cache contracts before optimizing:

- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/facade.ts#snapshot`, `#navSnapshot` — per-tick and cached-read work.
- `src/farmbench/core/rng.ts#uniform`, `src/farmbench/core/canonical.ts#canonicalHash`, `#compareCodeUnits` — repeated draw and serialization costs.
- `src/farmbench/engine/spatial/parallel/lod.ts#estimateGridMB`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache` — bounded grid and cache controls.
- `scripts/bench/`, `tests/unit/parallel-*.test.ts` — the benchmark and parity harnesses that define acceptable change.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated. Never change a value, a draw, a system order, or a hash to gain speed, and do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs. Do not update golden fixtures or the reference-year baseline as a shortcut.

## 6. Deliverables

**Analysis-only reminder:** produce documentation ONLY. Do NOT change any repository file. Every proposed fix belongs in `findings-and-fixes.md` as severity-ranked text with exact file/symbol-level detail; implementation is a later, separate request.

Create a folder named `prompt_results/code-quality-v2/hot-path-performance/` under `prompt_results/`. Within it create a `README.md` index, one document per step in section 3 (including before/after benchmark numbers and hash comparisons), and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Document the proposed optimizations in `findings-and-fixes.md` only (do NOT apply to source) and attach benchmark, golden, determinism, and reference-year output as evidence that output is bit-identical.
