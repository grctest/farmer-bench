# Verification — pilot and human-baseline farmer

Date: 2026-12-31

## Targeted tests

| Command | Result |
| --- | --- |
| `bun test tests/unit/season/pilot-evaluation.test.ts` | PASS — 6 tests, 0 fail |
| `bun test tests/unit/season/human-baseline.test.ts` | PASS — 5 tests, 0 fail |
| `bun test tests/unit/season/human-baseline-cli.test.ts tests/unit/tools/human-baselines-tool.test.ts tests/unit/runner/advanced-systems-status-tools.test.ts tests/unit/season/pilot-report-cli.test.ts` | PASS — 7 tests, 0 fail |

## Formatting / lint

| Command | Result |
| --- | --- |
| `bunx biome check src/farmbench/persistence/human-baseline-store.ts src/farmbench/season/human-baseline.ts src/farmbench/season/pilot.ts src/farmbench/season/cli.ts src/farmbench/tools/registry/advanced-systems.ts tests/unit/season/pilot-evaluation.test.ts tests/unit/season/human-baseline.test.ts tests/unit/season/pilot-report-cli.test.ts tests/unit/tools/human-baselines-tool.test.ts` | PASS — 0 errors, 4 pre-existing warnings (`noConsole` in cli.ts, three `noShadow` in advanced-systems.ts) |

## Regression-review verification

| Command | Result |
| --- | --- |
| `bun test tests/unit/season/pilot-evaluation.test.ts tests/unit/tools/human-baselines-tool.test.ts tests/unit/season/human-baseline.test.ts tests/unit/season/human-baseline-cli.test.ts` | PASS — 17 tests, 0 fail |
| `bun run deps:core` | PASS — no architecture violations in the moved persistence helper |
| `bun run api:barrels` | PASS |
| `bun run arch` | Only remaining violation is unrelated `runner/perturbation-roundtrip.ts` importing providers; the human-baseline violation is resolved |

## Documentation checks

| Command | Result |
| --- | --- |
| `lat check` (repository-wide) | 295 pre-existing errors unrelated to this report; `rg` filter over touched files shows no errors from `human-baseline*`, `pilot*`, `cli-commands`, `season-workflows`, `unit-season`, or `unit-tools`. |

## Checks not completed

| Command | Result |
| --- | --- |
| `bun run types` | FAIL (environment) — aborted after ~17 min with `FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory`, exit code SIGABRT. |
| `bunx tsc --ignoreConfig --noEmit ...` (targeted files) | `timeout 120` exit 124 (exceeded time budget). |

## Regression tests added

- `tests/unit/season/pilot-evaluation.test.ts` — provider+modelKey grouping; duplicate-attempt rejection; manifest projection carries provider; harness-failure replacement pair stays distinct (regression review fix).
- `tests/unit/season/human-baseline.test.ts` — `classifyHumanBaselineRecords` observes the `derived-from-kind` basis for mixed rows.
- `tests/unit/season/pilot-report-cli.test.ts` — default publication reader; `--no-verify-archives` diagnostic path; conflicting flags rejected.
- `tests/unit/tools/human-baselines-tool.test.ts` — `get_human_baselines` reads persisted records and stays read-only.
