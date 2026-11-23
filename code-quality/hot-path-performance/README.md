# Hot-path profiler — analysis-only audit

This folder audits FarmBench's runtime hot paths — tick advancement, rollup caches, observation building, seeded draws, and canonical hashing — under a hard determinism constraint. **It is analysis and documentation only.** No source file, test, config, `lat.md/` page, README, plan, deferred item, golden fixture, or reference-year baseline was modified. Every optimization below is a **proposed change** recorded in [findings-and-fixes.md](findings-and-fixes.md); implementation is a separate, explicit follow-up request.

## Method

- Grounded in the designated non-test design docs (`design-decisions.md#Resource discipline`, `simulation.md#Tick ordering`, `spatial-internals.md`, `testing.md#Determinism and parallelism`, `validity.md#Calibration and performance`) plus `architecture.md`, `core-primitives.md`, `provenance-integrity.md`, `spatial-realism.md`, `scripts-and-tooling.md`, `engine-support.md`, and the root `README.md`.
- Every claim was checked against real source with file/symbol/line citations; callers were traced through `src/` and `tests/`.
- Fixed seed `1` throughout. No live model provider was invoked. Only deterministic drivers, golden fixtures, parity suites, and the bench harnesses were used.
- Where a change could not be applied (read-only rule), the proposed variant was implemented **out of tree** in `/tmp/opencode/hotpath-audit/` and compared byte-for-byte and wall-clock against the shipped implementation importing the real repo modules. Those numbers are labelled "proposed variant" and are *not* repo modifications.
- Runtime toolchain: `bun 1.3.14` at `/workspace/.tools/bun1314/bin/bun` (the pinned version in `package.json`). `lat check` was invoked through the Lat tool; see [step-6-validation.md](step-6-validation.md) for the result.

## Verdict

The shipped hot paths are already substantially optimized: incremental canonical hashing, identity-cached snapshots/NAV, a bounded RNG prefix cache, bounded system-set cache, dirty-version rollup memoization, and an LOD memory ladder all exist and are wired in. The remaining wins are concentrated in (1) three uncached whole-state hashes per `executeCommand`, (2) uncached observation rebuilds that recompute a four-fold NAV score, and (3) per-draw RNG buffer/key allocation. Tick time is dominated by the real physics and night invariant checks (p50 ≈ 1.0 ms/tick, p95 ≈ 1.8 ms/tick over a full seed-1 year), not by orchestration overhead.

## Document index

| Step | Document | What it records |
|---|---|---|
| 1. Profile | [step-1-profile.md](step-1-profile.md) | Baseline `bench:tick` numbers (40 and 1,460 ticks), component timings, cache behaviour, and budget-fixture gaps. |
| 2. Hypothesis | [step-2-hypotheses.md](step-2-hypotheses.md) | The exact allocation / serialization / redundant computation targeted in each path and why values and ordering cannot change. |
| 3. Optimize conservatively | [step-3-proposed-optimizations.md](step-3-proposed-optimizations.md) | Proposed file/symbol-level edits with before/after numbers measured on an out-of-tree variant. |
| 4. Prove equivalence | [step-4-equivalence-proof.md](step-4-equivalence-proof.md) | 1,460 golden hashes, reference-year hash verification, RNG/canonical/NAV digests, and parity results. |
| 5. Bound resources | [step-5-resource-bounds.md](step-5-resource-bounds.md) | Existing caps and the resource contract every proposed change preserves. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | Commands run, pass/fail output, and environment blockers. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-08 with Evidence / Effect / Fix and a recommended order. |

## Cross-cutting facts

- A crop year is 1,460 ticks (4 phases × 365 days; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`). Standard runs remain bit-identical with realism code present (`README.md#Rulesets`, `lat.md/design-decisions.md#Realism behind data presence`).
- The single tick choke point is `src/farmbench/engine/tick.ts#runTick:72`; `src/farmbench/engine/facade.ts#endPhase:232` assembles systems, validates at Night close, and caches the default set.
- Cached reads already exist at `facade.ts#snapshot:312`, `facade.ts#navSnapshot:299`, `core/canonical.ts#canonicalStringifyCached:25`, and `runner/dispatcher.ts#snapshotCached:561`.
- The published budgets are `validity/performance.ts#PERFORMANCE_BUDGETS:33` (tick 50 ms, observation 25 ms, dispatch 100 ms), `validity/performance.ts#PERFORMANCE_BASELINE:500` (p95 tolerances ×3), and the synthetic realism p95 ≤ 500 ms / 365-day ratio ≤ 2 in `scripts/bench/tick-bench.ts:171` and `scripts/bench/year-proof.ts:195`.
