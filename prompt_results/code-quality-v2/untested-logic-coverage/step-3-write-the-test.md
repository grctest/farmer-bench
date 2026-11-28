# Step 3 — Write the test (proposed, not applied)

- **`persistScoredRun`** — `tests/unit/cli/`: injected data dir; assert `writeSnapshot`, `commitPhase` (kind `scored_run_completion`), `scoreRunAtStop`, `writeRunManifest`, `writeRunArchiveManifest` are exercised on success; assert a storage failure yields the `warn: scored run persistence failed: …` text while the command still exits 0. Add a spec leaf under `lat.md/tests/unit-cli.md` with one `// @lat:` per test. [source-verified]
- **`applyHarvestCompletion`** — extend `tests/unit/engine/crop-completion.test.ts` with a direct symbol-level case (seed `'1'`) pinning the `TypeError` precondition, the two completion paths, the `stones.damage` outcome and posting order. Add a `lat.md/tests/unit-engine.md` spec leaf and one `// @lat:` per test — the new file currently has none. [source-verified]
- **`invokeToolCore`** — `tests/unit/runner/`: guard order (round budget, JSON parse, max args bytes, unknown tool + 3-strike lock, external-labor gate, dry-run) plus idempotency-cache non-recharge; spec leaf under `lat.md/tests/unit-runner.md`. [source-verified]
- **`orchestrateSeason`** — two rejection cases (non-safe-integer / `< 1` `maxParallel` and `daysPerAttempt`) inside the existing season suite's `@lat:` describe block; no new spec leaf if the block already covers orchestration validation. [source-verified]

`lat.md/tests/tests.md` sets `require-code-mention: true`, so every new spec leaf must be referenced by exactly one `// @lat:` comment at its test. [committed-artifact]
