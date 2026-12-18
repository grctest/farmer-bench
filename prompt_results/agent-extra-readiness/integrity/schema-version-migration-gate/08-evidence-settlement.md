# Stage 8 — Evidence and settlement

**Prompt stage:** does a fixed-seed `--seed 1` year plus `tests/unit/persistence/run-store.test.ts` show migration-before-read enforced, or can a row slip through?

**Verdict: migration-before-read is enforced by construction at every store entry point, but there is no committed persistence probe for it, and a NULL-hash row can slip past the v5 check.** Findings: [FB-SV-01](findings-and-fixes.md#fb-sv-01--high-a-null-state_hash-is-accepted-as-legacy-at-any-schema-version-so-the-v5-hash-gate-is-bypassable-on-every-snapshot-read), [FB-SV-11](findings-and-fixes.md#fb-sv-11--low-committed-tests-do-not-cover-the-null-hash-bypass-a-commit-after-legacy-migration-or-a-readcommit-attempt-against-a-future-store).

**Operator constraint:** this audit ran no tests, no season and no benchmark. Per the runner brief, the fixed-seed probe is replaced by the static caller chain plus the committed artifacts below. Every claim here is source- or artifact-verified, not runtime-probed.

## Evidence traced

### The persisted 365-day season chain (static)

- Season invocation: `farmbench season ... --seed <seed> --days <n> --data-dir <dir>` (`src/farmbench/season/cli.ts`, seed options at 188-191 and 700-707, `days` default `SEASON_HORIZON_DAYS` at 862-863; `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` = 365 in `season/manager.ts`, line 9).
- `season/attempt.ts#executeAttempt` builds the run (`createRun`, 476-485) and, when a data directory is configured, opens a managed run store (`createManagedRun`, 497-509) with `snapshotMode: 'nightly'` and `snapshotRetention: 730`.
- Each phase is committed through the same path as stage 7 (`commitSessionPhase` → `store.commitPhase`).
- At the end, the terminal state is written explicitly (`attempt.ts`, 739-743), then `finishManagedRun` (756-762) → `finishRun` → `scoreRunAtStop`, which reads the opening (`run_opening`) and terminal snapshots through `parseSnapshotRow`, and finally the manifest/archive are sealed (764-773).

Because a fresh run directory starts at `user_version = 0`, every phase of a new season is written to a store that was migrated to v10 by `openRunStore` before the handle existed. A future-version store cannot start the season at all (stage 4), and a legacy directory is migrated on the writable open used for resume (stage 3).

### Committed fixed-seed artifacts

`docs/reference/scripted-year-baseline.json` records three 365-day dispatcher runs (seeds `1`, `2`, `3`, `days: 365`, `allFields: true`). Seed 1: `outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`. It is regenerated and checked by `scripts/check-reference-year.ts` (see `scripts/reference-year-common.ts`, imported at lines 19-23) through `runScriptedFarmYears(seed, years, ..., 'dispatcher')` (52-61), which uses the same `createSession`/`invokeTool` surface as an agent.

**Important limitation:** that scripted session is created without a persistence handle (`src/farmbench/runner/scripted.ts#createScriptedFarmSession`, 177-206 calls `createSession(run, undefined, undefined, ...)`). The committed reference year proves the 365-day engine/dispatcher loop is deterministic, but it does not exercise the SQLite store, migrations or the schema gate. It cannot show migration-before-read.

### The `run-store.test.ts` harness (test source, not executed)

- 30-111: unversioned store → writable open → migrated to 10 → `readRun` reads the migrated snapshot.
- 113-280: v1/v2/v4 stores → migrated → read; tasks/memory backfilled.
- 282-293: `user_version = 999` → `openRunStore` throws.
- 295-317: v1 store → read-only open throws; a raw read-only handle still reports version 1.
- `migration-verification.test.ts` 255-348 extends this to every version 1..9 and a tampered v4.
- No test performs a **commit** after a legacy migration, no test attempts a read/commit against a future store beyond asserting the open throws, and no test nulls `state_hash` on a valid state.

## What works

- Through the public store API, a snapshot read or commit cannot happen before migration: the handle is created only after `openRunStore` has migrated (writable) or refused (read-only).
- Settlement reads both opening and terminal state through the hash-and-invariant gate, so a state with `schemaVersion !== 1` cannot be scored.
- The fixed-seed reference year is deterministic and reproducible through the dispatcher tool surface (committed hashes for seeds 1-3).

## What is broken or missing

- A valid state with a NULL `state_hash` is accepted as legacy at v10 (FB-SV-01), so the v5 guarantee is not enforced on read.
- There is no committed persistence probe that migrates a legacy store and then commits/reads through the migrated handle (FB-SV-11); the fixed-seed artifact does not touch the store.
- The 365-day season is expensive to run; the audit's evidence for the gate is therefore structural rather than an end-to-end season trace.

## Fixes

1. Keep full seasons out of the gate: add a bounded persistence probe that (a) builds a v4 store, opens it, commits one phase with a new posting, reopens and verifies watermark + row, (b) nulls `state_hash` on a valid snapshot and expects `STATE_HASH_MISMATCH`, (c) opens a `user_version = 999` store and expects `RangeError` before any read or commit.
2. Apply the version-aware hash requirement from FB-SV-01 so the probe in (b) passes.
3. If a longer probe is ever wanted, use the season CLI with `--seed 1 --days 1` (or a handful of days) rather than 365; the migration gate is exercised at open, not by season length.
