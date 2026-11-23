# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed `--seed 1` year plus `tests/unit/persistence/run-store.test.ts` / `integrity.test.ts` show migration-before-read enforced, or can a row slip through?

## Intended contract (docs)

`lat.md/testing#Golden runs` (lines 19–23) and `lat.md/persistence-formats#Persisted JSON` (lines 19–23) say reads re-validate and re-hash so tampered data never reaches the engine. `lat.md/validity-evidence#Automated evidence assembly` (lines 43–46) says evidence is assembled from artifacts, not asserted in prose. The section-3 stage 8 asks for observable evidence that migration-before-read is enforced.

## What works

- **The seed-1 season settles through the store at the supported version.** `probe-season-full.ts` drove `createRun({seed:'1'})` → `createSession(run, undefined, {runId, store})` → `end_phase` (with `reflect` at the reflection gate) until `ticks === 1460`, then `readRun` and `scoreRunAtStop`. Observed: `ticks1460: true`, `finalClock {yearIndex:1, day:1, phase:'morning', ticks:1460}`, `userVersionAtEnd: 9`, `snapshotCount: 1825`, `dayLogCount: 1824`, `transcriptCount: 2550`, `readRunOk: true`, `scoreOutcome: "completed"`. Migration happened at open (fresh store v9); no read or commit downgraded or rejected the schema during the year. The probe log records one non-fatal harness artifact — a `reflect` call issued while in `morning` returned `PHASE_NOT_ALLOWED` — which did not stop the season from reaching 1460 ticks and is not a product finding.
- **The two referenced test files are green.** `bun test tests/unit/persistence/run-store.test.ts tests/unit/persistence/integrity.test.ts` → 21 pass, 0 fail, 85 assertions. They cover legacy migration (unversioned/v1/v2/v4), future rejection, read-only legacy refusal, tamper detection, malformed-state rejection, watermark append-only behavior, WAL completeness, and paged replay.
- **The positive gate behaviors are observable and repeatable.** Probe `store-gate-output.json` shows `1 → 9` before read, `legacyReadonly.error`, and both future-rejection errors — all consistent with the tests.

## What is broken or missing for an AI agent

- **"Migration-before-read enforced" is enforced at construction, not per read.** The evidence shows the gate fired once at `openRunStore`; the per-operation probes (`probe-read-bypass.ts`) show a row can slip through after open: a hash-valid snapshot with `schemaVersion: 2` loaded with `loadedSchemaVersion: 2`, and reads/commits succeeded at `user_version` 999 and 1. The test suite does not cover either post-open mutation, so it cannot detect the gap.
- **No test asserts that `assertStateInvariants` runs on a persisted read.** `integrity.test.ts:61-125` checks hash and shape only; a version-tampered but hash-valid row passes. This is precisely the scenario section 4 calls a "legacy row bypass," and the current harness treats it as valid.
- **Evidence completeness is not agent-facing.** There is no tool that returns the schema version alongside a read result (stages 1/7), so an agent cannot cite "read performed at schema 9" from its own transcript — the only proof lives in raw DB queries done by an operator probe.

## Fix

1. Add tests to `tests/unit/persistence/run-store.test.ts` that mutate `PRAGMA user_version` after open (to 1 and to 999) and assert the next `readRun` and `commitPhase` throw; add a test that a hash-valid `schemaVersion:2` snapshot is rejected on read.
2. Add a seed-1 regression that runs the full 1460-tick committing season and asserts `readSchemaVersion(store.db) === MIGRATIONS latest` at every Nth commit, not only at the end.
3. Surface `{ currentUserVersion, latestSupportedVersion }` through a read-only tool and in `CommitPhaseResult` so an agent can produce its own evidence of the gate (stages 1 and 7 fixes).

## Evidence citations

`tests/unit/persistence/run-store.test.ts:30-317,454-617`; `tests/unit/persistence/integrity.test.ts:59-187`; `bun test` result `21 pass / 0 fail / 85 expect() calls`; `--seed 1` probe fields `ticks1460`, `finalClock`, `userVersionAtEnd`, `snapshotCount`, `dayLogCount`, `transcriptCount`, `readRunOk`, `scoreOutcome`; `--seed 1` probe fields `readResult`, `loadedSchemaVersion`, `invariantResult`, `readWhileFuture`, `commitWhileFuture`.
