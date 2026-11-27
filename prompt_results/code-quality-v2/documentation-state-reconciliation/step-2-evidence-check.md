# Step 2 — Evidence check

Each claim was traced to a concrete source symbol or test. All entries below are **source-verified**; runtime execution was not possible (`bun` missing), so no claim is labelled runtime-probed.

## Command surface (claims 1–5, 16)

- `src/farmbench/cli.ts:64-74` `HELP` lists `smoke`, `run`, `catalog check`, `leaderboard`, `archive-run`, `export-run`, `import-run`, `replay`, `report`, `timeline`, `verify-run`, `verify-bundle`, `play`, `models`, `season`, `human-baseline`, `validity`, `publish`. `runCli` at :75-230 dispatches each; `models`, `season`, `human-baseline` use dynamic `import()` (:199-215), so `--help` stays provider-free.
- `src/farmbench/cli/commands/run.ts:181-186` — `driver ?? 'noop_loop'`, `years ?? 1`, `executionPath ?? 'dispatcher'`. `--driver ai` requires provider+model (:188-191) and delegates to `runSeasonCli` (:204-238).
- `src/farmbench/cli/commands/smoke.ts:13-18` — literal seed `'1'`, four phase advances, `canonicalStringify`/`sha256HexUtf8`; no farm state.
- `src/farmbench/runner/play.ts:59` `startPlayDay`, `:211` `runPlayCommand`, `:266` `runPlayCli`, `:282` `runPlayScript` — human play does go through registered tools, as documented.
- **Gap:** `src/farmbench/cli/commands/run.ts:76-140` `persistScoredRun` (module-private) creates a managed run, writes opening snapshot, commits terminal phase, calls `scoreRunAtStop`, writes run manifest and archive manifest; it is invoked at :305-322 only for `scripted_farm_year`, with persistence errors downgraded to a `warn` log (:316-321). No doc in `lat.md/` describes this path.

## Gates and validity (claims 6, 8–11)

- `package.json#scripts.check` is the single chain; `bun` absent → not executed.
- `src/farmbench/validity/gates.ts:188-236` `evaluateValidityGates` returns V1–V9 unconditionally and V10 only when `evidence.v10 !== undefined` (:232-235). `validityReleaseReport` (:250) passes only when all returned results pass.
- `src/farmbench/validity/methodology.ts:108` `METHODOLOGY_CHECKS` is an array of `{ id, planRef, statement, check }`; `scripts/methodology-check.ts` maps it to PASS/FAIL.
- `src/farmbench/engine/facade.ts:96` `createRun` resolves config and builds opening state; `engine/tick.ts:80` `runTick` advances the clock and runs `CANONICAL_SYSTEM_ORDER`: the README's "one 365-day year" is consistent with `core/calendar.ts:12` 365 days × `:21` 4 phases = 1,460 ticks.

## Static gate reimplementations (evidence for D-05, outside doc prose)

- Faithful Node reimplementation of `scripts/check-function-length.ts` → 12 functions over 800 lines (would fail).
- Faithful Node reimplementation of `scripts/check-file-length.ts` → 2 new oversized audit-output files and 2 source files grown 1 line past baseline (would fail).
- `tsc --noEmit` exit 0; Biome exit 0 with warnings; `lat check` exit 0.

## Readiness prose (claims 13–14)

`lat.md/testing-readiness.md:5` says "The fifteen provider-free, fixed-seed audits in `testing-readiness/README.md` follow the prompts in `testing_prompts/README.md`" and :9 says "The 52 provider-free audits in `prompts/testing_prompts/README.md` … write to `prompt_results/testing-readiness/<test>/`." These are audit artifacts, not implemented engine behavior; keeping them in `lat.md/` conflicts with the AGENTS.md rule that the graph be "a focused snapshot of the current implemented state, not a journal/changelog."
