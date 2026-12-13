# Findings and fixes - schema-version migration gate (re-run)

Fresh audit of current source. Ranked Critical/High/Medium/Low. Evidence class: source-verified
(file:line) unless noted. No runtime probe was authorized by the re-run rules.

Summary: Critical 0, High 0, Medium 3, Low 3.

---

## SVM-01 - `MIGRATIONS` has no integrity assertion and the version comes from fields, not indexes

- **Severity:** Medium
- **File/symbol:** `src/farmbench/persistence/migrations.ts#MIGRATIONS`;
  `src/farmbench/persistence/run-store.ts#migrate`, `#assertCurrentSchema`
- **Why:** the docs say the array index is the schema version
  (`lat.md/persistence-formats.md#Migrations module`), but `latestVersion` is
  `MIGRATIONS[MIGRATIONS.length - 1]?.version` (`run-store.ts:823`, `861`) and each
  `PRAGMA user_version` is set from a hand-written `migration.version` (`:827-850`). A
  duplicated, skipped or reordered version would make `latestVersion` wrong and record a
  non-contiguous version, after which the `>= 5` / `>= 10` feature gates
  (`snapshot-storage.ts:149`, `163`) misread the schema.
- **Exact fix:** at module load, assert versions are exactly `1..N` ascending and unique;
  in `migrate`, assert `migration.version === index + 1` (or write `index + 1`).
- **Positive regression scenario:** a normal store migrates 1..10 and `user_version` is 10.
- **Negative regression scenario:** inserting a second `{ version: 5 }` entry throws at module
  load instead of silently skipping v6.

---

## SVM-02 - Legacy backfills bless unverified state instead of rejecting it

- **Severity:** Medium
- **File/symbol:** `src/farmbench/persistence/run-store.ts#backfillStateHashes`,
  `#backfillOpeningStates`
- **Why:** `backfillStateHashes` (`run-store.ts:972-995`) hashes whatever `parsePersistedState`
  accepts and never runs `assertStateInvariants`; `backfillOpeningStates` (`:937-969`) writes
  the earliest snapshot as the immutable opening after the same shape-only parse. Both run
  inside the v5/v8 migrations (`:834-848`), the last moment at which the absence of an original
  hash could be handled honestly. Afterwards a tampered legacy row is indistinguishable from
  legitimate data.
- **Exact fix:** validate each row with `assertStateInvariants` and abort the migration with a
  `PersistedDataError` naming the snapshot id on failure; optionally mark the run
  `legacyUnverified` instead of silently blessing it.
- **Positive regression scenario:** a clean v4 store migrates and reads identically.
- **Negative regression scenario:** a v4 store with an out-of-range field fails migration and
  leaves `user_version` at 4.

---

## SVM-03 - v10 adds `row_hash` columns without backfilling historical rows

- **Severity:** Medium
- **File/symbol:** `src/farmbench/persistence/migrations.ts#MIGRATIONS` (v10);
  `src/farmbench/persistence/snapshot-storage.ts#parseHashedRow`
- **Why:** migration 10 (`migrations.ts:195-205`) only adds columns and indexes;
  `parseHashedRow` returns the payload unverified when `row_hash` is NULL
  (`snapshot-storage.ts:234-255`). Every pre-v10 posting and event is therefore unverifiable
  forever, although the schema is described as tamper-evident.
- **Exact fix:** add v11 that backfills `row_hash` from `payload_json` (a JS backfill like
  `backfillStateHashes`), then treat NULL as a mismatch at `>= 11`.
- **Positive regression scenario:** a v9 store migrates and all ledger/event rows verify on read.
- **Negative regression scenario:** a NULLed hash after v11 raises `ROW_HASH_MISMATCH`.

---

## SVM-04 - Migration test coverage is partial

- **Severity:** Low
- **Evidence class:** committed-artifact
- **File/symbol:** `tests/unit/persistence/run-store.test.ts:113` (versions 1, 2, 4 only);
  `:282-293` (future version, writable only); `:295-317` (read-only legacy only)
- **Why:** versions 3 and 5-9 - the ones carrying the backfills and the watermark/row-hash
  gates - are not exercised, and neither is a read-only future store. A regression in the v7
  JSON backfill or the v8 opening backfill would not fail a test.
- **Exact fix:** parameterize the legacy test over versions 1..9 and add a read-only future
  case expecting `newer than supported`.
- **Positive regression scenario:** all versions migrate to 10 and the read-only future path
  rejects.
- **Negative regression scenario:** a deliberately broken v7 statement fails the v7 case.

---

## SVM-05 - Raw `db` handle bypasses the version gate

- **Severity:** Low
- **File/symbol:** `src/farmbench/persistence/run-store.ts` (`RunStore.db`);
  `src/farmbench/runner/dispatcher.ts#invokeToolCore`
- **Why:** the gate protects the typed API, but `db` is exposed (`run-store.ts:117`) and handed
  to tools (`dispatcher.ts:1466-1469`), so any caller with the handle can query rows regardless
  of version. The handle only exists after a successful open, so this is defense-in-depth.
- **Exact fix:** keep `db` internal to the persistence layer or hand tools a narrow read-only
  interface.
- **Positive regression scenario:** tools keep working through the narrow helpers.
- **Negative regression scenario:** no code can prepare arbitrary SQL against the run store
  without an explicit operator-only escape hatch.

---

## SVM-06 - WAL pragmas run before the future-version check

- **Severity:** Low
- **File/symbol:** `src/farmbench/persistence/run-store.ts#openRunStore`
- **Why:** `PRAGMA journal_mode = WAL` and `synchronous = FULL` (`run-store.ts:309-310`)
  mutate the database before `migrate` rejects a newer schema (`:823-828`). Opening an
  unsupported store read-write should be side-effect free.
- **Exact fix:** read the version (or run an `assertCurrentSchema`-style precheck) before
  executing journal/synchronous pragmas.
- **Positive regression scenario:** normal stores still open in WAL with `synchronous=FULL`.
- **Negative regression scenario:** opening a v999 store leaves its bytes and file set
  unchanged.

---

## Verified working (not re-reported)

- Forward migrations apply in order, transactionally, resumable after failure
  (`run-store.ts:821-856`).
- Future versions are rejected on read-write and read-only paths (`:823-828`, `:859-872`).
- Read-only access never migrates (`:305-307`; test `run-store.test.ts:295-317`).
- Watermark and row-hash gates are schema-driven (`snapshot-storage.ts:147-183`).
- Snapshot rows are re-hashed and invariant-checked on read (`snapshot-storage.ts:321-350`).
- The state `schemaVersion` gate rejects anything but 1 (`engine/state/invariants.ts:122`, `215`).
