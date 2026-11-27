# Step 6 — Validation (evidence attachment)

All commands below were **actually run** in this session (runtime-probed). No repository file was modified to make a check pass.

## `lat check`

```
$ ./node_modules/.bin/lat check
All checks passed in 33.0s
Tip: Install ripgrep (rg) for faster code scanning.
EXIT=0
```

This is the tool-level evidence that all *enforced* sections are covered exactly once. It does **not** cover `lat.md/tests/unit-engine.md` because that file lacks `require-code-mention: true` (source-verified at `node_modules/@lat.md/core/dist/cli/check.js:298`).

## `bun run types` / `bun run lint`

```
$ bun run types   EXIT=0
$ bun run lint    EXIT=0   (478 warnings, 3 infos; Biome does not fail on warnings)
```

## `bun test` (partial)

```
$ bun test     # terminated by tool timeout at 600 s
bun test v1.4.5 (a7733435c)
tests/unit/anti-mint.test.ts:
(fail) anti-mint invariant > caller prices never change cash across sale and value paths
  ^ this test timed out after 5000ms.
... ENOENT: no such file or directory, open '/workspace/farmer-bench/plan-prompt/crops-09-pumpkin.md'
... ENOENT: ... 'plan-prompt/automation-06-grain-dryer-controller.md'
... ENOENT: ... 'plan-prompt/finance-07-collateral-lien.md'
10 (fail) lines captured before termination; no final summary was produced.
```

The `plan-prompt/**` fixtures do not exist in this tree; `tests/unit/final-bio-crops.test.ts:98` and `tests/unit/final-finance-schema-deadlines.test.ts:230,244` read them. These are pre-existing failures unrelated to spec/backlink governance. A full green `bun test` was **not** observed, so this audit does not claim one.

## `bun run check`

```
$ bun run check   EXIT=1
$ bun run scripts/check-file-length.ts
prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json has 1558 lines; maximum is 1500 (new oversized file)
prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.raw.txt has 1560 lines; maximum is 1500 (new oversized file)
src/farmbench/engine/observe-alerts.ts grew to 2375 lines; baseline is 2374
src/farmbench/engine/observe-views.ts grew to 3467 lines; baseline is 3466
error: script "file-size" exited with code 1
```

Two of the four failures are concurrent-agent output artifacts; two are a stale `scripts/file-size-baseline.json` (lines 301–302) against committed source. Resolution of `file-size` would next reach `bun run cycles`, which was run separately and exited 1 (71-module engine SCC). See the architecture audit.

## Targeted suites (runtime-probed, green)

```
$ bun test tests/unit/engine/state-immutability.test.ts tests/unit/architecture.test.ts
4 pass, 0 fail (3.58s)
$ bun test tests/unit/core/errors.test.ts tests/unit/rng-isolation.test.ts tests/unit/parallel-determinism.test.ts
10 pass, 0 fail (1.52s)
$ bun test tests/unit/persistence/persisted-json-boundaries.test.ts tests/unit/runner/invoke-batch-rollback.test.ts tests/unit/tools/boundary.test.ts
31 pass, 0 fail (19.20s)
```

## Blocker

A fully green `bun test` and `bun run check` could not be produced without modifying forbidden files; both are recorded as observed failures rather than assumed passes.
