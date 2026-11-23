# Step 6 — Validation

All commands below were run read-only against the shipped tree at fixed seed `1`. No live provider was used. No repository file was created or modified by this audit (all deliverables live in `code-quality/hot-path-performance/`).

## 6.1 Environment notes

- `bun` is not on `PATH`; the pinned `bun 1.3.14` at `/workspace/.tools/bun1314/bin/bun` was used via `PATH=/workspace/.tools/bun1314/bin:$PATH`.
- Git rejects commands in this workspace with `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`. `bun run check` was re-run with an env-only override (`GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0=/workspace/farmer-bench`); no git config file was changed.
- The `lat` CLI is not installed on `PATH`; `lat locate` returned "No sections matching query" and `lat check` returned `Check failed` without diagnostics. These are pre-existing environment/tooling conditions; no `lat.md/` file was touched by this audit.

## 6.2 Results

| Check | Command | Result |
|---|---|---|
| Tick benchmark | `bun run bench:tick --ticks 40 --seed 1` (twice, incl. `--budget`) | PASS; `TICK BENCH GATE PASS`; standard p95 11.322–11.521 ms, synthetic p95 0.858–0.911 ms, checksum 33.8787 |
| Full-year tick benchmark | `bun run bench:tick --ticks 1460 --seed 1` (twice) | PASS; standard p50 1.020/1.031 ms, p95 1.823/1.859 ms; synthetic p95 0.239/0.243 ms, checksum 1236.5729 |
| Golden + determinism + rollup cache | `bun test tests/golden tests/unit/parallel-rollup-cache.test.ts tests/unit/parallel-determinism.test.ts tests/unit/parallel-no-clock.test.ts tests/unit/parallel-pool-persistent.test.ts` | PASS — `17 pass, 0 fail, 93 expect() calls` |
| Reference-year baseline | `bun run reference:check` | PASS — `Reference year verified (3 seeds, 1 fields, 12 scenarios).` |
| Aggregate static gates | `bun run check` (with env-only safe.directory) | All static stages PASS: file-size (6,315 files, 11 baselined), function-size (574 files), architecture (281 engine files), orphans, unused-exports, floating-promises, cycles, catalog, realities, checklist, security (1,616 files, 10 non-blocking), methodology (6 checks), api manifest (1,000 exports), release-check, reference:check |
| Aggregate test stage | `bun test` inside `bun run check`, and standalone | **1 pre-existing failure**: `tests/unit/agent-readiness-v2-crossfile.test.ts:56` expected `"manage_bees"`, received `"send_to_processing"` (`HF-5/HF-14 apiary observation`); 12 pass / 1 fail in that file. The aggregate run was terminated by the 900 s harness timeout during `tests/unit/cli.test.ts`, so no full-suite summary line was produced. |
| Lat graph | `lat check` | `Check failed` (tool returned no detail); unrelated to this audit, which wrote nothing under `lat.md/` |

Exact failing-test output (reproduced in isolation):

```
error: expect(received).toBe(expected)
Expected: "manage_bees"
Received: "send_to_processing"
(fail) HF-5/HF-14 apiary observation > apiary slice, alerts and bees lever reach get_observation
12 pass; 1 fail
```

## 6.3 Checks deliberately not run

- `scripts/bench/parallel-bench.ts` — unconditionally writes `realism/bench/bench.json`, `H-profile-top10.json`, and `H-scaling-table.md` (`:399-408`); running it would modify the repository.
- `scripts/bench/year-proof.ts` — writes `realism/bench/year-proof.json` by default; its two 1,460-tick years would also duplicate the already-measured harness and add no new equivalence signal.
- `bun run golden:update`, `bun run reference:year`, `bun run api:manifest` (without `--check`), and `git config` changes — all would mutate committed artifacts or configuration.

## 6.4 Interpretation

The shipped hot paths are green on every deterministic gate relevant to this audit: full-run hashes, reference-year hashes, RNG isolation, parallel parity, rollup invalidation, and the tick budget. The failing apiary/opportunity-order test is a pre-existing observation-ordering issue outside the scope of hot-path performance (it concerns which opportunity is advertised first, not how fast the observation is built); it is not caused by any change in this audit because none was applied. The one validation gap that *does* concern performance work is that the standard-tick regression gate silently passes without a committed baseline fixture; that is finding F-04.
