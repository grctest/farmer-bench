# Validation evidence (raw command output)

Captured 2026-11-25 UTC from `/workspace/farmer-bench` with `export PATH="$PWD/node_modules/.bin:$PATH"`. All commands are read-only.

## Environment / types

```
$ bun --version
1.3.14

$ bun run types
$ tsc --noEmit
EXIT_TYPES=0
```

## `lat check`

```
lat_check tool result: Check failed
$ lat --help
/usr/bin/bash: line 1: lat: command not found
EXIT=0
```

The `lat_check` tool exposes no detailed diagnostics and no `lat` CLI binary exists on PATH. Read-only approximations:

```
$ bun /tmp/opencode/lat-ref-check.ts
Total @lat refs: 1480; section refs checked: 1480; unresolved: 3
 - tests/unit/p0-canonical-persistence.test.ts:41 missing heading chain "Core unit tests#canonical state invariants" in lat.md/tests/unit-core.md (unit-core#Core unit tests#canonical state invariants)
 - tests/unit/p0-canonical-persistence.test.ts:137 missing heading chain "Persistence unit tests#P0 persistence invariants" in lat.md/tests/unit-persistence.md (unit-persistence#Persistence unit tests#P0 persistence invariants)
 - tests/unit/validity/release-verifiers.test.ts:79 missing heading chain "Validity unit tests#release verifiers" in lat.md/tests/unit-validity.md (unit-validity#Validity unit tests#release verifiers)

$ bun /tmp/opencode/lat-symbol-check.ts
Source-symbol links checked: 2373; suspicious: 0

$ bun /tmp/opencode/lat-link-check.ts
Broken relative markdown links: 0

$ bun /tmp/opencode/lat-para-check.ts
Files scanned: 79; leading paragraphs >250 chars: 0
```

## Focused coverage — core + tools + providers + persistence

```
$ bun test --coverage tests/unit/core tests/unit/tools/boundary.test.ts tests/unit/tools/tool-arg-keys.test.ts tests/unit/tools/insurance-readiness-fixes.test.ts tests/unit/providers tests/unit/persistence
 src/farmbench/core/calendar.ts                                   |   100.00 |   93.96 | 96,99,114,124,137,160,166,206
 src/farmbench/core/canonical.ts                                  |   100.00 |   94.78 | 110,131,136,150-152
 src/farmbench/core/errors.ts                                     |  100.00 |  100.00 |
 src/farmbench/core/fallback-warnings.ts                          |  100.00 |  100.00 |
 src/farmbench/core/first.ts                                      |    0.00 |   14.29 | 9,15-19
 src/farmbench/core/ids.ts                                        |   87.50 |   78.57 | 117-129,140-141
 src/farmbench/core/money.ts                                      |   94.12 |   87.80 | 34-40,61,72,75,143,146,154-156
 src/farmbench/core/numerics.ts                                   |  100.00 |   90.48 | 38,45-47
 src/farmbench/core/rng.ts                                        |  100.00 |   97.68 | 140,166-167,336-339,395,512-513
 src/farmbench/persistence/persisted-json.ts                      |  100.00 |  100.00 |
 src/farmbench/providers/types.ts                                 |  100.00 |  100.00 |
 src/farmbench/tools/registry-types.ts                            |  100.00 |  100.00 |
 src/farmbench/tools/tool-codes.ts                                |   88.89 |   97.40 | 120-133
 ...
 196 pass
 0 fail
 4176 expect() calls
 Ran 196 tests across 33 files. [23.23s]
 EXIT=0
```

## Focused coverage — core + property/core (prefix cache now covered)

```
$ bun test --coverage tests/unit/core tests/property/core
 src/farmbench/core/fallback-warnings.ts |  100.00 |  100.00 |
 src/farmbench/core/rng.ts               |  100.00 |   95.16 | 140,336-339,395,456-469,512-513
 ...
 57 pass
 0 fail
 160773 expect() calls
 Ran 57 tests across 13 files. [3.42s]
 EXIT=0
```

Repeat (same command, second run):

```
 57 pass
 0 fail
 160773 expect() calls
 Ran 57 tests across 13 files. [3.26s]
 EXIT=0
```

## Focused coverage — money

```
$ bun test --coverage tests/unit/core/money.test.ts tests/property/core/money.test.ts tests/unit/p0-canonical-persistence.test.ts
 src/farmbench/core/money.ts |  100.00 |   94.31 | 61,72,75,143,154-156
 EXIT=0
```

## Focused coverage — calendar

```
$ bun test --coverage tests/unit/core/calendar.test.ts tests/unit/catalog/calendar.test.ts tests/property/engine/seasonal-boundaries.test.ts tests/unit/engine/p2-capacity-night-controls.test.ts tests/unit/runner/phase-ownership.test.ts
 src/farmbench/core/calendar.ts |  100.00 |   93.96 | 96,99,114,124,137,160,166,206
 42 pass / 0 fail / 6901 expect() calls / Ran 42 tests across 5 files. [4.78s]
 EXIT=0
```

## Focused coverage — `blockedAlternatives`

```
$ bun test --coverage tests/unit/runner/dispatcher.test.ts tests/unit/runner/invoke-guards.test.ts tests/unit/runner/dry-run-safety.test.ts
 src/farmbench/tools/tool-codes.ts |   66.67 |   94.06 | 120-133,607,621-624,665-677
 25 pass / 0 fail / Ran 25 tests across 3 files. [4.50s]

$ bun test --coverage tests/unit/agent-readiness-v2-crew-solo.test.ts tests/unit/agent-readiness-wave-h.test.ts
 src/farmbench/tools/tool-codes.ts |   80.00 |   95.55 | 127-132,607,621-624,665-677

$ bun test --coverage tests/unit/w3-runner.test.ts tests/unit/engine/deferred-wiring.test.ts tests/unit/engine/p1-ancillary-income.test.ts tests/unit/engine/owner-work-capacity.test.ts
 src/farmbench/tools/tool-codes.ts |   80.00 |   95.55 | 127-132,607,621-624,665-677

$ bun test --coverage <all six injury-related suites>
 src/farmbench/tools/tool-codes.ts |   80.00 |   95.55 | 127-132,607,621-624,665-677
 54 pass / 0 fail / Ran 54 tests across 6 files. [5.48s]
```

## Focused coverage — providers / tick

```
$ bun test --coverage tests/unit/providers
 src/farmbench/providers/prompt.ts    |  100.00 |   98.47 | 517-522,610-611
 src/farmbench/providers/types.ts     |  100.00 |  100.00 |
 src/farmbench/providers/transport.ts |   83.33 |   76.67 | 59-70,80-81
 71 pass / 0 fail / Ran 71 tests across 11 files. [7.09s]

$ bun test --coverage tests/unit/engine/tick.test.ts tests/unit/engine/invariants.test.ts tests/unit/engine/tick-completeness.test.ts tests/unit/engine/state-immutability.test.ts
 src/farmbench/engine/tick.ts |  100.00 |  100.00 |
 22 pass / 0 fail / Ran 22 tests across 4 files. [2.32s]
```

## Full-suite coverage attempt (blocker)

```
$ timeout 840 bun test --coverage
EXIT=124
tests/unit/cli.test.ts:
{"timestamp":"2026-11-25T01:21:52.465Z","level":"info","message":"run started","tool":"noop_loop"}
{"timestamp":"2026-11-25T01:22:29.787Z","level":"info","message":"run completed","tool":"noop_loop"}
{"timestamp":"2026-11-25T01:22:29.788Z","level":"info","message":"run started","tool":"scripted_farm_year"}
{"timestamp":"2026-11-25T01:27:06.425Z","level":"info","message":"run completed","tool":"scripted_farm_year"}
(fail) CLI > runs the scored scripted farm-year driver [276637.76ms]
  ^ this test timed out after 90000ms.
...
tests/unit/zz-todo-v3-contracts.test.ts:
789 |         { FARMBENCH_DATA_DIR: dataDir },
790 |         (text) => output.push(text),
791 |         (text) => errors.push(text),
792 |       );
793 |       expect(code).toBe(0);
794 |       expect(errors).toEqual([]);
                           ^
error: expect(received).toEqual(expected)
- []
+ [
+   "rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)",
+ ]
(fail) todo v3 contracts > season report leaderboard equals the CLI leaderboard from artifacts [187.47ms]
```

Isolation of the reproducible failure:

```
$ bun test tests/unit/zz-todo-v3-contracts.test.ts
EXIT=1
...
(fail) todo v3 contracts > season report leaderboard equals the CLI leaderboard from artifacts [178.03ms]
 37 pass
 1 fail
 4262 expect() calls
 Ran 38 tests across 1 file. [8.33s]
```

## Read-only behavior probes

```
$ bun /tmp/opencode/coverage-probe.ts
first([]) => undefined
firstOrThrow([], "herd cohorts") THREW RangeError: herd cohorts must have at least one entry
roundHalfEvenRatio(4n,3n) => "1"
roundHalfEvenRatio(5n,3n) => "2"
blockedAlternatives(all,0) => ["get_owner_status","rest_until_fit","end_day"]
blockedAlternatives(all,1) => ["get_owner_status","rest_until_fit","assign_task","delegate_work_order","end_day"]

$ bun /tmp/opencode/coverage-probe2.ts
canonicalStringify(Map with numeric key) THREW TypeError: Canonical JSON Map keys must be strings
canonicalStringify(class instance) THREW TypeError: Canonical JSON only allows plain objects
canonicalStringify(symbol key) THREW TypeError: Canonical JSON does not allow symbol keys
canonicalStringify(accessor) THREW TypeError: Canonical JSON does not allow accessor properties
absoluteRunDay(-1,1) THREW RangeError: year index must be a non-negative safe integer
absoluteRunDay(0,366) THREW RangeError: day must be a safe integer within the crop year
weekdayForRunDay(1,-1) THREW RangeError: year index must be a non-negative safe integer
runDayFromCalendarDate(13,1) THREW RangeError: month must be an integer from 1 through 12
```

## Zero-reference greps

```
$ grep -rn "firstOrThrow\|\bfirst(" tests --include=*.ts
tests/property/engine/state-canonical.test.ts:31:const field = first(state.fields);
... (local helper defined at state-canonical.test.ts:25; no core/first imports)

$ grep -rn "nextSequenceNumber\|uniqueNoticeId\|uniqueId" tests --include=*.ts
tests/unit/engine/tier0-notice-id.test.ts:3,13,14
tests/unit/p0-canonical-persistence.test.ts:8,102,105
tests/unit/tools/w1b-livestock-tool-fixes.test.ts:3,74,75,76
(=> ids.ts helpers are covered by other suites, not a gap)

$ grep -rn "fc.assert" tests/property --include=*.ts | wc -l
35
$ grep -rn "seed:" tests/property --include=*.ts
only rng-calibration.test.ts:182 is a fast-check { seed: 1 }
```

## Repo state note

`git status --porcelain` shows many pre-existing modifications (probe files, `lat.md/.cache/**`, etc.) whose mtimes predate this audit (e.g. cache file mtime `2026-11-24 23:32:44`, source `2026-11-24 19:00:35`). This audit wrote only to `/workspace/farmer-bench/code-quality-v2/untested-logic-coverage/` and to `/tmp/opencode/` scratch scripts.
