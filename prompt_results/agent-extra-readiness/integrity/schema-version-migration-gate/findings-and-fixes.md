# Findings and fixes

Severity summary: **Critical 0 · High 1 · Medium 5 · Low 5**.

Evidence basis: static source reading in this checkout, plus committed docs and test sources. No test, season, or benchmark was executed (operator constraint: limited compute, read-only audit). Every finding below cites a `file#symbol` pair and its live-caller chain; "no caller" findings cite the exhaustive search that proves it.

The boundary gate itself is sound: `openRunStore` rejects a newer schema before any write-side pragma, migrates a legacy store forward in per-version transactions before returning a handle, and refuses to open a legacy store read-only. The findings are about what happens *inside* an already-opened store and about the surfaces that are supposed to report or recover the version.

---

## FB-SV-01 — HIGH: a NULL `state_hash` is accepted as "legacy" at any schema version, so the v5 hash gate is bypassable on every snapshot read

**Where:** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (lines 338-360; the null branch is 346-352), reached from `src/farmbench/persistence/snapshot-storage.ts#readSnapshotImpl` (371-387).

**Live caller chain:**

- `src/farmbench/runner/replay-cursor.ts#openReplayCursor` (line 84) → `RunStoreReader.readSnapshotStates` (`src/farmbench/persistence/run-store.ts`, 607-632, `parseSnapshotRow` at 624) → CLI `replay --frames` (`src/farmbench/cli/commands/replay.ts`, 64-72).
- `RunStore.readLatestSnapshot` (`run-store.ts`, 590-592) → `readLatestSnapshotImpl` (`snapshot-storage.ts`, 363-368) → `readSnapshotImpl` → `parseSnapshotRow`; the same path serves `RunStore.readRun` (`run-store.ts`, 396), `RunStore.scoreRunAtStop` (opening at 430, terminal at 431) and `readOpeningStateImpl` (`run-store.ts`, 970).
- `GET /api/runs/:runRef/integrity` (`src/_elysia/app/src/routes/runs.ts`, 735-808) reads the latest snapshot at line 759.

**Evidence:**

```ts
// snapshot-storage.ts#parseSnapshotRow, 345-352, 359
const stored = row.state_hash ?? null;
if (stored !== null && stored !== recomputed) {
  throw new PersistedDataError('STATE_HASH_MISMATCH', ...);
}
...
return { state, stateHash: stored ?? recomputed };
```

A row with `state_hash = NULL` is returned as if verified, with a freshly computed hash. Migration v5 backfills every pre-v5 row (`run-store.ts#backfillStateHashes`, 1025-1049), and the sibling row-hash reader rejects NULL after v10 (`snapshot-storage.ts#parseHashedRow`, 243-249: "has no stored digest"). `tests/unit/persistence/integrity.test.ts` only sets `state_hash = NULL` together with state that already fails invariants (lines 114-146 and 169-177), so the null-hash branch itself is never the thing under test.

**Why it matters:** `state_hash` is the only authenticity check over `state_json`; `assertStateInvariants` validates shape and arithmetic, not authorship. A shape-valid and invariant-valid substitution of a snapshot, or a row whose digest was lost in a partial restore, loads silently. `readSnapshotStates` even reports the recomputed hash back to replay as though it had been verified.

**Fix:** give `parseSnapshotRow` an explicit policy instead of a version-blind tolerance, for example:

```ts
export function parseSnapshotRow(
  row: { readonly state_json: string; readonly state_hash?: string | null },
  options: { readonly requireHash?: boolean } = {},
): { readonly state: FarmState; readonly stateHash: string } {
  ...
  if (stored === null && options.requireHash === true) {
    throw new PersistedDataError(
      'STATE_HASH_MISMATCH',
      'snapshot has no stored state hash',
    );
  }
```

and in `readSnapshotImpl` call it as `parseSnapshotRow(row, { requireHash: readSchemaVersion(db) >= 5 })` (read the version once per query). `readOpeningStateImpl` can require unconditionally because `run_opening.state_hash` is `NOT NULL`. Add a test that mirrors `migration-verification.test.ts`'s "a NULL row hash is a mismatch" (353-391) for `state_snapshot`: write a valid state, set `state_hash = NULL`, and expect `STATE_HASH_MISMATCH`.

---

## FB-SV-02 — MEDIUM: the only schema-version readout is unreachable for exactly the stores that are not current, so it always reports "10 / 10"

**Where:** `src/_elysia/app/src/routes/runs.ts` `/api/runs/:runRef/integrity` (735-808, fields at 784-786) and `src/_astro/src/islands/RunDetail.tsx` (887-912).

**Live caller chain:** `GET /api/runs/:runRef/integrity` → `openRun` (`runs.ts`, 129-136) → `inspectRun` (`src/farmbench/persistence/run-manager.ts`, 175-193) → `openRunStore(..., { readonly: true })` (`run-store.ts`, 303) → `assertCurrentSchema` (895-908), which throws for `version > latest` and for `version < latest`.

**Evidence:** The view is built only after the store opens:

```ts
// runs.ts, 784-786
const integrity: RunIntegrityView = {
  schemaVersion: store.readSchemaVersion(),
  latestSchemaVersion: store.expectedSchemaVersion(),
```

Because `assertCurrentSchema` requires exact equality, both fields are always `10` when the route succeeds. The UI's mismatch branch (`RunDetail.tsx`, 906-911: "A save from a newer schema is refused rather than read with guessed fields") can never render. A legacy or future store produces a `BAD_REQUEST` error instead of a version readout. On the agent side there is no equivalent at all: the tool registry exposes `get_run_config` (`src/farmbench/tools/registry/foundation.ts`, 203-210) for run provenance, and a search of `src/farmbench/tools` for `readSchemaVersion`/`user_version` returns nothing.

**Why it matters:** an agent (or operator) cannot see the store's version or the latest supported version before deciding whether a run is usable, and the one field pair built to answer that question is tautological.

**Fix:** add a version-tolerant inspect path (open a raw read-only `Database`, read `PRAGMA user_version`, compare with `MIGRATIONS.at(-1)?.version` and report `supported: boolean` without asserting), and use it for the integrity route's version badge before attempting the full `inspectRun`. If a full store read is wanted, degrade gracefully when the version is not current instead of failing the route. For the agent, either expose the same pair on an existing read tool or add a small `get_persistence_status` tool backed by that inspect path.

---

## FB-SV-03 — MEDIUM: there is no CLI path that migrates an existing run store; the writable branch of `withSingleRun` has zero callers and legacy runs are invisible to dashboard recovery

**Where:** `src/farmbench/cli/with-single-run.ts#withSingleRun` (29-62; writable branch at 42-44).

**Live caller chain:** the eight CLI callers all pass `{ readonly: true }`: `verify-run.ts` (17-20), `replay.ts` (64-67, 130-133, 204-207, 334-337), `timeline.ts` (20-23), `report.ts` (13-16), `archive-run.ts` (14-17). The unit test also passes `readonly: true` (`tests/unit/cli/with-single-run.test.ts`, 26, 57, 85). A repo-wide search for `readonly: false` returns no match.

**Evidence:** `assertCurrentSchema` (`run-store.ts`, 903-907) throws `run store schema N must be migrated to M before read-only access` for every legacy store, and every CLI command that opens an existing run is read-only. The writable `openRunStore(dbPath)` branch at `with-single-run.ts:44` is dead. On the dashboard side, `SessionsManager.recover` opens each run read-only (`src/_elysia/app/src/sessions/manager.ts`, 1624-1626) and swallows failures (1673-1674), so a legacy human run is never listed; the writable `restore` path (1689) only runs for an already-registered session. The only writable open of an existing store is that restore path, plus tests and temporary directories.

**Why it matters:** after any schema bump, old runs become unreadable from the CLI and invisible to the dashboard, with no supported command to migrate them. The error message tells the operator to migrate but exposes no way to do it.

**Fix:** add a `farmbench migrate <dir>` command (or a `--migrate` flag on `verify-run`/`report`) that calls `withSingleRun(dir, { readonly: false }, ...)` and closes immediately; alternatively let `recover()` attempt a writable open when the read-only open fails with the "must be migrated" `RangeError`. That also gives the writable branch its first caller.

---

## FB-SV-04 — MEDIUM: `version.ts#SCHEMA_VERSION` is a published constant with no live caller, and `public-api.md` claims it gates store migrations while the store's truth is `MIGRATIONS.at(-1).version` (10)

**Where:** `src/farmbench/version.ts#SCHEMA_VERSION` (line 8: `export const SCHEMA_VERSION = 1;`, comment "Current persisted-state schema version for migration gating"), re-exported by `src/farmbench/public/ops-config.ts` (line 9).

**Live caller chain:** `version.ts` → `public/ops-config.ts` → public API barrel/manifest. No other module imports `SCHEMA_VERSION` (repo-wide search finds only those two files plus unrelated same-named constants in `tools/registry.ts` `TOOL_SCHEMA_VERSION` and `_elysia/app/src/protocol.ts`). `openRunStore` never reads it; the latest store version is computed as `MIGRATIONS.at(-1)?.version` in `run-store.ts` at 833 (`expectedSchemaVersion`), 886 (`assertSupportedSchemaVersion`) and 897 (`assertCurrentSchema`).

**Evidence:** `lat.md/public-api.md` line 33 says "The schema version gates migrations: openRunStore refuses a database newer than the supported version". That is true of the store's `MIGRATIONS` length, not of `SCHEMA_VERSION = 1`. The same number `1` is also used by `FarmState.schemaVersion` (`engine/state/types.ts`, 375), tool descriptors (`tools/registry.ts`, 233) and HTTP envelopes (`_elysia/app/src/protocol.ts`, 16), so four unrelated version domains share the name.

**Why it matters:** a consumer (or auditing agent) that reads the published `SCHEMA_VERSION` to decide whether it can read a run store concludes "version 1" when the store is at 10. It is an advisory constant that cannot change any decision.

**Fix:** keep `SCHEMA_VERSION` for the persisted artifact/state domain but rename it `STATE_SCHEMA_VERSION` (with a deprecation alias if the public manifest must stay stable), correct its comment, and add a separate `STORE_SCHEMA_VERSION` derived from `MIGRATIONS` in `persistence/migrations.ts`. Update `lat.md/public-api.md` and `lat.md/persistence-formats.md` to say the store version comes from the migration table.

---

## FB-SV-05 — MEDIUM: append watermarks are trusted without reconciling against the rows actually in `ledger`/`events`

**Where:** `src/farmbench/persistence/snapshot-storage.ts#readWatermarks` (111-126) and `#persistLedgerAndEvents` (142-230; slice points at 155-160).

**Live caller chain:** `RunStore.commitPhase` (`run-store.ts`, 513-536) → `commitPhaseImpl` (1275-1307) → `writeSnapshotImpl` (`snapshot-storage.ts`, 62-107) → `persistLedgerAndEvents` → `readWatermarks`. The counterpart reset is `RunStore.truncateRunAfter` (`run-store.ts`, 578-588) → `truncateRunAfterImpl` (1173-1220, watermarks reset at 1198-1210).

**Evidence:** the only guard is against the *state arrays* shrinking:

```ts
// snapshot-storage.ts, 155-160
const postingStart =
  state.ledger.postings.length < watermarks.postingCount
    ? 0
    : watermarks.postingCount;
```

No code compares `watermarks.postingCount` with `SELECT COUNT(*) FROM ledger WHERE run_id = ?` (or with the max rowid). `readLedgerRows` (277-284) returns whatever rows exist without an expected-count check. `truncateRunAfterImpl` deliberately zeroes the watermarks because a stale cursor is known to be unsafe (comment at 1208-1210), which shows the invariant is not self-healing. A store restored from a partial backup, or with deleted ledger rows, will silently skip re-persisting the missing prefix while `persistLedgerAndEvents` keeps advancing the watermark.

**Why it matters:** the watermark is the v5 append-only guarantee, but it is a write-only cursor that no reader verifies; evidence can be missing while the store reports a clean watermark.

**Fix:** before computing `postingStart`/`eventStart`, read the persisted counts once (`SELECT COUNT(*) AS count FROM ledger WHERE run_id = ?`, same for `events`) and fall back to `0` when the table is behind the watermark. Optionally surface `watermark vs persisted count` on the integrity view so an operator can see a divergence.

---

## FB-SV-06 — MEDIUM: snapshot metadata columns (`tick`, `year_index`, `day`, `phase`) are unverified side data, not covered by `state_hash`

**Where:** `src/farmbench/persistence/run-store.ts#readSnapshotStates` (607-632) and `src/farmbench/persistence/run-store.ts#listSnapshotsImpl` (1223-1272).

**Live caller chain:** `openReplayCursor` (`replay-cursor.ts`, 84-100) → `readSnapshotStates`; `RunStore.listSnapshots` (`run-store.ts`, 634-636) → `listSnapshotsImpl`; the Elysia integrity route uses `listSnapshots` for its commit rows (`runs.ts`, 745-757); `SessionsManager.restore` uses the last `listSnapshots` entry for the restored day/phase (`manager.ts`, 1695, 1642-1650).

**Evidence:** `state_hash` is the SHA-256 of `state_json` only. `readSnapshotStates` returns `tick: row.tick` beside `clock: parsed.state.clock` without comparing them (623-631). `listSnapshotsImpl` reconstructs a clock from the stored columns and sets `ticks: row.tick` (1261-1270) without reading `state_json` at all. Migration v7 backfills those columns once from `state_json` (`migrations.ts`, 139-150), but nothing re-derives or cross-checks them afterwards. A tampered `tick` column therefore changes replay frame ticks and `seekCursor` binary search (`replay-cursor.ts`, 126-150) while the hashed state stays valid.

**Why it matters:** replay ordering and the operator's "latest day/phase" view trust unhashed metadata. The hash verifies the state but not the coordinates used to select it.

**Fix:** in `readSnapshotStates`, reject a row when `row.tick !== parsed.state.clock.ticks` (and, when the v7 columns are non-null, when `year_index/day/phase` disagree with `parsed.state.clock`). For `listSnapshotsImpl`, either verify metadata against `state_json` (cheap enough if paged and the state blob is already needed for replay) or label the fields as unverified in `RunCommitRowView` and stop using them for restore decisions (use `readSnapshotStates` for the latest frame instead).

---

## FB-SV-07 — LOW: `parsePersistedState`'s strict mode has no caller

**Where:** `src/farmbench/persistence/persisted-json.ts#parsePersistedState` (100-105, strict body 157-186).

**Live caller chain:** production callers are `snapshot-storage.ts` (342), `run-store.ts` (1006, 1040, 1105) and `engine/state/invariants-standing-reload.ts` (23); test callers are `zz-todo-v3-contracts.test.ts` (455, 754), `enh-lending-desk.test.ts` (180) and `enh-drying-batch-queue.test.ts` (104). None passes `{ strict: true }`; a repo-wide search for the option finds only unrelated `strict` options (Ajv, handler surfaces).

**Evidence:** `lat.md/persistence.md` line 35 documents the strict mode as a real capability. It is dead code: no read path requires safe-integer clock/money fields or object collection elements.

**Why it matters:** the documented stronger validation is never applied, so a legacy snapshot with float ticks or non-object collection elements is accepted by shape and only caught (if at all) by the invariant hub.

**Fix:** use `{ strict: true }` in `parseSnapshotRow` for stores at the latest schema version, or delete the option and the doc sentence. If kept, add a test that a fractional `clock.ticks` fails under strict and passes without it.

---

## FB-SV-08 — LOW: migration v3 persists normalized rows from unvalidated snapshots, while validation only happens later in v5

**Where:** `src/farmbench/persistence/run-store.ts#migrate` (844-881; v3 branch 851-855, v5 branch 856-861), `#backfillNormalizedRecords` (1094-1111), `#backfillStateHashes` (1025-1049), `#assertLegacyInvariants` (1052-1061).

**Live caller chain:** `openRunStore` writable (303-341) → `migrate` → v3 transaction → `backfillNormalizedRecords` → `persistLedgerAndEvents`/`persistTasksAndMemory`; later the v5 transaction → `backfillStateHashes` → `assertLegacyInvariants`.

**Evidence:** `backfillNormalizedRecords` calls `parsePersistedState` and immediately persists ledger/event/task/memory rows (1104-1110). It never calls `assertLegacyInvariants`. `backfillStateHashes` does call it (1043). Because each migration commits separately, a v0 store whose snapshot is shape-valid but invariant-invalid reaches `user_version = 4` with normalized rows already written; the v5 transaction then aborts (the tampered-v4 test at `migration-verification.test.ts`, 325-348, shows the fail-closed behavior and that `user_version` stays 4). Rows written from a snapshot that is later removed or fixed remain in `ledger`/`events` and are blessed by the v10 row-hash backfill (`backfillRowHashes`, 1068-1091).

**Why it matters:** a failed migration can leave evidence derived from an invalid state behind, and v10 cannot distinguish it from genuine history.

**Fix:** call `assertLegacyInvariants(state, snapshot.id)` in `backfillNormalizedRecords` before `persistLedgerAndEvents`, matching the v5 backfill. That makes the v3 transaction fail atomically instead of committing rows from a state that v5 will reject.

---

## FB-SV-09 — LOW: the version gate trusts `PRAGMA user_version` as an unvalidated integer with no range or shape check

**Where:** `src/farmbench/persistence/run-store.ts#assertSupportedSchemaVersion` (884-892), `#assertCurrentSchema` (895-908), `#migrate` (844-881).

**Live caller chain:** `openRunStore` (303-341) → both assert functions; `migrate` re-calls `assertSupportedSchemaVersion` at 847.

**Evidence:** the only test is `version > latestVersion`. A negative `user_version` (SQLite stores a signed 32-bit integer; `PRAGMA user_version = -1` is legal) passes as "legacy", and `migrate` then runs every migration from v1 against the existing schema, which fails with a raw duplicate-column error if the file is already at a later shape. Conversely a store that claims `user_version = 10` but lacks the v10 columns passes both asserts (they never inspect `sqlite_master`/`PRAGMA table_info`) and fails later with a raw SQLite error at the first read. `migration-verification.test.ts` (394-424) only covers a future version.

**Why it matters:** the version integer is the single schema authority; corrupt or forged values are not distinguished from honest ones at the gate.

**Fix:** reject `version < 0` in `assertSupportedSchemaVersion` with a `RangeError` naming the corrupt value, and in `assertCurrentSchema` verify the tables/columns the latest migration requires (for v10: `state_snapshot.state_hash/year_index/day/phase`, `run_meta.posting_watermark/event_watermark`, `run_opening`, `grid_snapshot`, `ledger.row_hash`, `events.row_hash`) before returning a handle, reporting a clear "schema claims N but is missing X" error.

---

## FB-SV-10 — LOW: the commit path does not assert state invariants or the state `schemaVersion`, unlike every read path

**Where:** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (62-107); `src/farmbench/persistence/run-store.ts#writeSnapshot` (506-511) and `#commitPhaseImpl` (1275-1307).

**Live caller chain:** `RunStore.commitPhase` (513-536) → `commitPhaseImpl` → `writeSnapshotImpl` → `persistLedgerAndEvents` + insert. The agent path adds a check before this: `invokeToolCore` calls `assertStateInvariants(nextState)` (`runner/dispatcher.ts`, 1618-1639). But the `RunStore` returned by the public `openRunStore` also exposes `writeSnapshot`/`commitPhase` directly, with no gate.

**Evidence:** `writeSnapshotImpl` canonicalizes and inserts without validating. `parseSnapshotRow` (`snapshot-storage.ts`, 338-360) does call `assertStateInvariants` on read. The asymmetry means a caller of the public store API can persist a state with `schemaVersion: 2` (or any invariant violation); the write succeeds and the failure surfaces later on read, after the bad row is durable.

**Why it matters:** a future migration or a buggy caller can poison the store; the read gate then turns it into an unreadable run instead of a rejected commit.

**Fix:** call `assertStateInvariants(state)` at the top of `writeSnapshotImpl` (it already imports the hub at line 12) and wrap failures in `PersistedDataError('INVALID_PERSISTED_DATA', ...)` with the run id. Cost is one pass per snapshot, not per tick.

---

## FB-SV-11 — LOW: committed tests do not cover the null-hash bypass, a commit after legacy migration, or a read/commit attempt against a future store

**Where:** `tests/unit/persistence/run-store.test.ts` (30-111 unversioned, 113-280 v1/v2/v4, 282-293 future, 295-317 read-only legacy), `tests/unit/persistence/migration-verification.test.ts` (255-292 v1..v9, 294-323 v9 evidence, 325-348 tampered v4, 352-391 NULL row hash, 394-424 future ordering), `tests/unit/persistence/integrity.test.ts` (98-151 NULL state hash only with broken invariants).

**Evidence:** legacy tests read after migration but never write/commit; the future test only asserts that `openRunStore` throws, so no read/commit is attempted through the (non-existent) handle; the only NULL `state_hash` cases pair the null hash with state that already fails invariants. There is no test that a valid state with a nulled hash is rejected, and no test that a migrated store's watermark path behaves correctly on its first commit.

**Why it matters:** the high finding above would be caught by a single focused test, and the "migration before commit" guarantee has no regression test.

**Fix:** add three tests: (1) valid state + `state_hash = NULL` → `STATE_HASH_MISMATCH`; (2) legacy v4 store → `openRunStore` → `commitPhase` with one new posting → reopen → the posting is present and the watermark equals the state length; (3) a v999 file → `openRunStore` throws before `journal_mode` changes (already covered by 394-424) and a raw read-only handle still sees `user_version = 999`.

---

## What works (verified, not findings)

- `MIGRATIONS` is a contiguous 1..10 forward-only table guarded at module load and again in `migrate` (`migrations.ts`, 205-223; `run-store.ts`, 845). The array index is the recorded version.
- A future store is rejected before `journal_mode = WAL` mutates the file (`run-store.ts`, 319-326, 884-892); `migration-verification.test.ts` 394-424 checks the file bytes and the absence of `-wal`/`-shm`.
- A writable open migrates every legacy version in per-version transactions and backfills state hashes, openings and row hashes before returning a handle (`run-store.ts`, 844-881; `migration-verification.test.ts`, 255-348).
- A read-only open requires the exact latest version and migrates nothing (`run-store.ts`, 317-318, 895-908).
- Every facade snapshot read goes through `parseSnapshotRow`, which re-hashes and runs `assertStateInvariants` (`snapshot-storage.ts`, 338-360; `invariants.ts#assertStateInvariants`, 127-130, rejects any `schemaVersion !== 1`).
- `persistLedgerAndEvents` gates watermarks at `>= 5` and row hashes at `>= 10`; the legacy full-scan branch is live during the v3 migration transaction, when `user_version` is still 2 (`snapshot-storage.ts`, 149, 163; `run-store.ts`, 851-855).
- Rollback resets watermarks so the next commit rescans (`run-store.ts#truncateRunAfterImpl`, 1198-1210).
