# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
plus fixed-seed runtime probes. Evidence classes: `source-verified` and
`runtime-probed`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller |
|---|---|---|---|---|
| `src/farmbench/persistence/snapshot-storage.ts#readSchemaVersion` | yes | yes | yes | `run-store.ts` (`migrate`, `assertSupportedSchemaVersion`, `assertCurrentSchema`, `RunStore.readSchemaVersion`) and `persistLedgerAndEvents` |
| `src/farmbench/persistence/migrations.ts#MIGRATIONS` | yes | yes | yes | `run-store.ts` (`migrate`, `assertSupportedSchemaVersion`, `assertCurrentSchema`, `expectedSchemaVersion`), `assertMigrationSequence` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `snapshot-storage.ts#parseSnapshotRow`, `run-store.ts` legacy backfill, tick/dispatcher validation |
| `src/farmbench/persistence/run-store.ts#migrate` | yes | yes | no (module-private) | `openRunStore` (sole live caller) |
| `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` | yes | yes | yes | `snapshot-storage.ts` read helpers called by `run-store.ts` |
| `src/farmbench/persistence/run-store.ts#assertCurrentSchema` | yes | yes | no (module-private) | `openRunStore` read-only branch |
| `src/farmbench/persistence/run-store.ts#assertSupportedSchemaVersion` | yes | yes | no (module-private) | `openRunStore` writable branch + `migrate` |

## Source files cited

- `src/farmbench/persistence/snapshot-storage.ts` — present
- `src/farmbench/persistence/migrations.ts` — present
- `src/farmbench/persistence/run-store.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/persistence/persisted-json.ts` — present
- `src/_elysia/app/src/routes/runs.ts` — present (operator integrity view)
- `tests/unit/persistence/migration-verification.test.ts` — present
- `tests/unit/persistence/run-store.test.ts` — present
- `tests/unit/persistence/integrity.test.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/persistence-formats.md#Snapshot storage module` | yes |
| `lat.md/persistence-formats.md#Migrations module` | yes |
| `lat.md/invariants.md#Invariant hub` | yes |
| `lat.md/persistence.md#Run store` | yes |

## Runtime probes (fixed-seed / `--seed 1`)

### Probe A — legacy / future / read-only / state-version gate

A legacy v4 store (replaying `MIGRATIONS` 1..4 SQL, with run_meta, snapshot and
ledger rows) opened writable. Observed:

```
legacyV4: readSchemaVersion=11, expectedSchemaVersion=11, runLoaded=true, ledgerRows=1
futureStore (user_version=999): error="run store schema 999 is newer than supported schema 11"
  files=["future.sqlite"]  fileUnchanged=true
futureStore readonly: error="run store schema 999 is newer than supported schema 11"
readonlyLegacy (v4): error="run store schema 4 must be migrated to 11 before read-only access"
  userVersionAfter=4
state schemaVersion=2 snapshot read: error="state schemaVersion must be 1"
```

### Probe B — watermark gate and commit gate

```
legacyCommit (v4 -> v11):
  schemaVersion=11
  watermarksBefore={postingCount:0, eventCount:0}
  watermarksAfter={postingCount:1, eventCount:0}
  ledgerRows=1, expectedPostings=1
  committed={dayLogId:1, snapshotId:2, transcriptId:null}
  readAfterCommit tick=1
fresh store:
  schemaVersion=11, expected=11
  committed={dayLogId:1, snapshotId:2, transcriptId:null}, latestTick=1
```

No path was found where a pre-v5 row bypasses the `readSchemaVersion >= 5`
watermark gate: `openRunStore` migrates before returning a handle, and the v3
normalised backfill runs while `user_version` is 2 (gate reads `< 5`, so it
rescans from zero).

### Probe C — `--seed 1` dispatcher loop (short)

`createRun({ seed: '1' })` + `createSession(..., { store })` + `invokeTool('end_phase')`
through the public tool surface; the loop stopped at reflection (`PHASE_NOT_ALLOWED`,
expected), leaving:

```
seed="1", schemaVersion=11, expectedSchemaVersion=11
finalClock={yearIndex:0, day:2, phase:"morning", ticks:4}
snapshots=5, dayLogs=4, ledgerRows=19, gridRecords=1, readLatestTick=4
```

### Existing test suites

| Suite | Result |
|---|---|
| `bun test tests/unit/persistence/migration-verification.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/persistence/run-store.test.ts` | 25 pass, 3 fail (see findings) |
| `bun run farmbench smoke --seed 1` | pass (`phasesAdvanced=4`) |

Failures in `run-store.test.ts`:

- `migrates schema version 4 and backfills its snapshot` — fails with
  `PersistedDataError: ledger row hashes do not match snapshot content`
  (test fixture omits ledger/event rows; see F-02).
- `scores from the immutable opening after snapshot retention prunes it` — NAV
  mismatch (unrelated to schema gating; see F-05 note).
- `recovers committed state after a process kill and scores the stop point` —
  stdout assertion failure (unrelated to schema gating).

## Year-scale evidence

A committed 365-day seed-1 reference artifact exists at
`docs/reference/scripted-year-baseline.json` (kind `reference-year-baseline`,
`days: 365`); seed 1 reports `outcome: "completed"`, `openingNavCents: 35110638`,
`terminalNavCents: 12064668`, `profitCents: -23045970`. It is a scripted driver
reference, not a per-day schema-gate trace.

## Limitation

Full 365-day **live** dispatcher years are impractical in this environment
(~10 s+ per simulated day). The live dispatcher evidence is therefore a
short `--seed 1` probe (Probe C) plus the committed seed-1 reference artifact
for year-scale validity; the schema-gate behaviour itself is
version-transition code exercised by Probes A/B and the migration suite.

## Summary

- Source anchors checked: 7; missing: 0; zero-caller: 0.
- lat.md references resolved: 4/4.
- Runtime gates confirmed: legacy migration, future rejection, read-only
  assertion, state schemaVersion rejection, watermark cursor, phase commit.
- Findings: see [findings-and-fixes.md](findings-and-fixes.md).

## Post-implementation re-verification (2026-12-31)

Commands run after the fixes, with exact results:

| Command | Result |
|---|---|
| `bun test tests/unit/persistence/run-store.test.ts -t "migrates schema version"` | 3 pass, 0 fail (v1/v2/v4 fixtures) |
| `bun test tests/unit/persistence/migration-verification.test.ts` | 17 pass, 0 fail (includes new per-call schema gate and `latestSchemaVersion` tests) |
| `bun test tests/unit/persistence/integrity.test.ts -t "get_commit_integrity"` | 1 pass, 0 fail (asserts `schemaVersion`, `latestSchemaVersion`, `schemaCurrent`) |
| `bun test tests/unit/persistence/run-store.test.ts` | 11 pass, 2 fail — both are the pre-existing F-05 scoring/CLI failures unrelated to schema gating |
| `bunx biome check src/farmbench/persistence/migrations.ts src/farmbench/persistence/run-store.ts src/farmbench/persistence/snapshot-storage.ts src/farmbench/tools/registry/observe.ts tests/unit/persistence/run-store.test.ts tests/unit/persistence/migration-verification.test.ts tests/unit/persistence/integrity.test.ts` | 0 errors; 2 pre-existing `noShadow` warnings in `run-store.ts` |
| `lat check` | 266 pre-existing repository errors; no errors in modified docs (`lat check md` filtered to modified files: empty) |
| `bun run farmbench smoke --seed 1` | pass (`phasesAdvanced: 4`) |

New/changed regression coverage:

- `migration-verification.test.ts` → `snapshot row helpers re-check the schema version per call` (raw `Database` at v4 and v999 rejected by `readLatestSnapshotImpl`/`writeSnapshotImpl`).
- `migration-verification.test.ts` → `latestSchemaVersion matches the last migration entry`.
- `integrity.test.ts` → `get_commit_integrity exposes verified rows and detects tampering` now asserts the agent-visible `schemaVersion`/`latestSchemaVersion`/`schemaCurrent` fields.
- `run-store.test.ts` → v1/v2/v4 migration fixtures now seed `ledger`/`events` rows and the v4 `transcript_entry` table; all three are green.

