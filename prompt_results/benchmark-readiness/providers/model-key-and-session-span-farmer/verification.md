# Verification — model-key-and-session-span-farmer

All commands were run from `/workspace/farmer-bench`.

## Targeted tests

- `bun test tests/unit/validity/release-verifiers.test.ts -t "V10 recomputes"`
  - exit 0 — `V10 recomputes the ranked count per provider-model pair` passed (two providers × 3 attempts sharing `shared-model`, submitted 6, independent minimum 3 → V10 fails with `recomputed=mismatch`).
- `bun test tests/unit/validity/release-verifiers.test.ts -t "V10 board evidence reflects the board count"`
  - exit 0 — passed (existing V10 recompute path still works with the added `provider` field).
- `bun test tests/unit/validity/release-verifiers.test.ts -t "publish gate accepts an injected lightweight harness"`
  - exit 0 — passed.
- `bun test tests/unit/season/season-resume.test.ts -t "reuses completed attempts"`
  - exit 0 — passed; asserts `runConfigIdentity.sessionSpanDays === 1` and rejection of `sessionSpanDays: 30` with `/sessionSpanDays/`.
- `bun test tests/unit/season/season-resume.test.ts -t "harness-failure manifest"`
  - exit 0 — passed; a `recordHarnessFailure` manifest has no `modelSettings`, carries `runConfigIdentity.sessionSpanDays === 1`, and resume with span 30 rejects with `/sessionSpanDays/`.
- `bun test tests/unit/season/season-resume.test.ts -t "foreign, unsealed"`
  - exit 0 — passed (existing tamper rejection path unchanged).
- `bun test tests/unit/season/orchestration-report.test.ts -t "two providers serving the same model name"`
  - exit 0 — passed; `medianNavByModel` and `buildModelCostReports` keep `openrouter/shared-model` and `opencode/shared-model` separate.

## Lint / format

- `bunx biome check <touched files>`
  - exit 0; only one pre-existing warning in `src/farmbench/validity/publish-gate.ts` line 214 (`rerun !== undefined && ...` optional-chain suggestion), unrelated to this change.

## Types

- `bun run types` (`tsc --noEmit`)
  - FAILED at the environment level: `FATAL ERROR: CALL_AND_RETRY_LAST Allocation failed - JavaScript heap out of memory` after ~24 minutes (SIGABRT). The repository-wide program does not fit the default 4 GB heap in this parallel-agent container.
- Scoped follow-up attempts:
  - `bunx tsc --noEmit -p /tmp/tsconfig-br-model-span.json` (the three changed source files + three changed test files, typeRoots pointed at the repo) — exit 124 (timed out at 300 s).
  - `bunx tsc --noEmit -p /tmp/tsconfig-br-model-span-src.json` (three changed source files only) — exit 124 (timed out at 240 s).
- Type-contract reasoning instead confirmed by inspection: `AttemptRunConfigIdentity` gained `sessionSpanDays: number`; the only producers are `attempt.ts#attemptRunConfigIdentity` (returns it) and the `orchestration-report.test.ts` identity literal (updated). `RUN_CONFIG_IDENTITY_FIELDS` uses `satisfies readonly (keyof AttemptRunConfigIdentity)[]`, and all fields are compared through the identical key union. No other constructor of the identity exists (`rg` over `src`, `tests`, `scripts`).

## lat check

- `timeout 90 lat check`
  - exit 0 with 293 pre-existing errors across the repository (unrelated broken `@lat` links and long leading paragraphs). No error reported for the edited line in `lat.md/season-workflows.md`.

## Environment limits / not run

- Full test suite, golden/reference regeneration and coverage were not run (explicitly out of scope for this lightweight verification).
