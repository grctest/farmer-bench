# Step 6 — Validation

Run repeated fixed-seed runs, `bun run reference:check`, golden tests, determinism/parallel-parity tests, and `bun run check`.

Environment: `bun` was not on `PATH`; the working binary `/workspace/.tools/bun` (v1.4.4) was used with `PATH=/workspace/.tools:$PATH`. No source/test change was made to pass any check.

## Validation results

| Check | Command | Result | Key output |
|---|---|---|---|
| Reference year | `bun run reference:check` | **PASS** | `Reference year verified (3 seeds, 1 fields, 12 scenarios).` exit 0 |
| Golden runs | `bun test tests/golden` | **PASS** | `5 pass; 0 fail; 9 expect() calls` across 2 files |
| Determinism / parallel / RNG | `bun test tests/unit/parallel-determinism.test.ts tests/unit/rng-isolation.test.ts tests/unit/core/rng.test.ts tests/unit/core/rng-distributions.test.ts tests/unit/scoring/observation-determinism.test.ts tests/unit/parallel-pool-persistent.test.ts tests/unit/parallel-rollup-cache.test.ts` | **PASS** | `27 pass; 0 fail; 129 expect() calls` across 7 files |
| Two in-process fixed-seed seasons | custom probe, seed `1` ×2 | **PASS** | 1,460/1,460 tick hashes equal; 365/365 dated days equal; final hash `bc088f62…0dfb` both |
| Cross-process repeat | custom probe, 3 separate bun processes | **PASS** | same final hash all three runs; 0 tick/day diffs |
| Seed sensitivity | contrast probe, seed `2` | **PASS** | final hash `65770170…5d55`; weather/bids/prices differ on same days |
| CLI noop_loop determinism | `bun run farmbench run --driver noop_loop --seed 1` ×2 | **PASS** | identical stdout hash `09ecbe3d…a05b` |
| CLI scripted determinism | `bun run farmbench run --driver scripted_farm_year --seed 1` ×2 | **PASS** | identical stdout hash `401a173a…7e27` |
| CLI seed sensitivity | same with `--seed 2` | **PASS** | different stdout hash `b354bf16…bdf` |
| CLI no seed | `bun run farmbench run --driver noop_loop` ×2 | **NON-REPRODUCIBLE (expected)** | hashes `ecb23a21…8fb6` vs `8450ebd0…cb83`; fixed with `FARMBENCH_SEED_MODE=fixed` → both `09ecbe3d…a05b` |
| Full aggregate | `bun run check` | **FAIL / BLOCKED** | reached `bun test`; one unrelated stable failure, then command hit the 15-minute budget |
| Knowledge graph | `lat check` (dedicated tool) | **BLOCKED (environment)** | bare `Check failed`; `lat_locate`/`lat_search`/`lat_section` return no data; no `lat` CLI installed |

## `bun run check` detail

With an env-injected `safe.directory` (no git config file change: `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0=/workspace/farmer-bench`), the aggregate gate progressed through every scripted stage successfully:

- `file-size`, `function-size`, `arch`, `orphans`, `unused-exports`, `floating-promises`, `cycles`, `realities:check`, `checklist:check`, `security`, `methodology:check`, `api:check`, `release-check`, `reference:check` all completed; e.g. `Security audit passed: 1616 files … 10 non-blocking finding(s).`, `public API manifest matches 1000 exports`, `Release check passed.`, `Reference year verified …`.
- `bun test` then reported one stable failure:

```
tests/unit/agent-readiness-v2-crossfile.test.ts:56
  expect(observation.opportunities?.[0]?.tool).toBe('manage_bees');
  Expected: "manage_bees"   Received: "send_to_processing"
  (fail) HF-5/HF-14 apiary observation > apiary slice, alerts and bees lever reach get_observation
```

Re-running that single file reproduced the failure (`12 pass; 1 fail; 55 expect() calls`), and `git status` showed no modifications under `src/` or `tests/`, so this is a genuine pre-existing test failure unrelated to determinism. The aggregate command was then terminated by the command timeout (`SIGTERM`) during the remaining test files. On a first attempt without the env-injected `safe.directory`, `bun run check` stopped immediately at `check-file-length.ts` with `fatal: detected dubious ownership in repository` — an environment condition, not a source defect. Earlier in that same run `biome check src tests scripts` reported `Checked 1183 files … Found 295 warnings; Found 1 info` and exited without blocking.

## Interpretation

The determinism-specific gates are green: reference-year hashes, all 1,460 golden phase hashes, RNG isolation, parallel parity (0/1/2/4/8 workers), rollup-cache invalidation, and repeated fixed-seed engine/CLI runs all pass. The red aggregate gate is attributable to one unrelated apiary-observation test and the environment's git ownership/timeout limits; it is recorded as a blocker rather than "fixed" because this audit is read-only and the test belongs to a different readiness focus.
