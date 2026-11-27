# Step 6 — Validation (planned, intentionally not executed)

## Operator constraint

**Command-based validation was intentionally skipped per operator instruction.** No `bun`,
`bun test`, benchmark, golden/determinism/reference-year check, or `lat check` was run. This audit
used only `Read`, `Grep`, `Glob`, and the fast `lat_*` lookup tools. No repository file was changed;
the only writes are the documents in `code-quality-v2/hot-path-performance/`.

Consequently there is **no attached benchmark, golden, determinism, or reference-year output** and
no measured before/after numbers. The projections in [step 4](step-4-equivalence-proof.md) are
clearly labelled hypothetical and must not be reported as measured results.

## Evidence actually available (source-only)

- Exact `file:line` citations for every finding in [findings-and-fixes.md](findings-and-fixes.md).
- File/directory existence checks: no `realism/` directory exists; bench scripts' default paths
  (`tick-bench.ts:218`, `check-budgets.ts:18,28`, `parallel-bench.ts:401-405`, `year-proof.ts:236`)
  therefore have no fixtures in this checkout.
- Repo-wide call-site searches confirming: only `runner/reflection.ts:52` uses
  `canonicalStringifyCached`; only `providers/prompt.ts:372` uses `cachedObservation`; `cachedFieldRollup`
  has only test callers; `executeCommand` has only test callers in `src/`.
- Design-doc cross-checks against `lat.md/design-decisions#Resource discipline`,
  `simulation#Tick ordering`, `validity#Calibration and performance`, `testing#Determinism and
  parallelism`, `provenance-integrity#Canonical hashing`, and `remediation-state#Canonical state
  and persistence`.

## Validation plan for a later implementer (not run here)

Execute at fixed seed 1, in this order, capturing artifacts:

1. **Baseline first (HP-03).** Commit a reviewed `realism/baseline/2026-11-11/baseline.perf.json`,
   make `tick-bench.ts:216-228` and `check-budgets.ts:58-75` fail closed, then run
   `bun run bench:tick --seed 1 --budget` and `bun scripts/bench/check-budgets.ts`.
2. **Unit / determinism gates.**
   - `bun test tests/unit/rng-isolation.test.ts`
   - `bun test tests/unit/parallel-determinism.test.ts`
   - `bun test tests/unit/parallel-pool-persistent.test.ts`
   - `bun test tests/unit/parallel-rollup-cache.test.ts`
   - `bun test tests/unit/engine/canonical-omission.test.ts` and the state-immutability suite.
3. **Golden.** `bun test tests/golden/noop-run.test.ts` (all 1,460 hashes and dated occurrences
   unchanged; no fixture edit).
4. **Reference year.** `bun run reference:check` (NAVs, lot counts, profitability flags, hashes;
   `docs/reference/scripted-year-baseline.json` frozen).
5. **Full gate.** `bun run check` (lint, size, types, architecture, cycle/orphan checks, catalog,
   security, methodology, API, reference check, tests).
6. **Performance.** Re-measure tick/observation/dispatch/scoring against
   `validity/performance.ts#PERFORMANCE_BUDGETS:33-48` and the frozen baseline ×1.1 gate.

## Acceptance rules

- Every hash comparison in [step 4](step-4-equivalence-proof.md) must be exact; "close enough" is a
  failure because comparability depends on bit identity.
- No change to a value, draw, system order, RNG stream, canonical key order, golden fixture, or
  reference baseline is allowed as a way to make a check pass.
- If a proposed optimization cannot be proven bit-identical, it must be dropped, not altered to
  hide the difference.
- Re-run `lat check` after the later implementation so documentation (`lat.md/provenance-integrity.md:11`,
  `lat.md/core-primitives.md:41`, `lat.md/code-quality-improvements.md:40`) matches the restored
  behavior; it was not run in this analysis pass.
