# Stages 3-4 - Legacy-store probe and future-store probe

Lens: do forward migrations run before any snapshot read on a pre-v5 store, and is a store
newer than `MIGRATIONS` rejected?

## Stage 3 - Legacy-store probe

**What the code does.** Opening a writable store runs `migrate` (`run-store.ts:311`,
`:821-856`):

1. `version = readSchemaVersion(db)`; `latestVersion` from the last `MIGRATIONS` entry.
2. Reject if `version > latestVersion`.
3. For each migration with `version > current`, execute in a transaction and set
   `PRAGMA user_version` inside the same transaction. Versions 3, 5 and 8 additionally run
   backfills (`backfillNormalizedRecords`, `backfillStateHashes`, `backfillOpeningStates`)
   before bumping the version (`:834-848`).

Because `openRunStore` migrates before returning the handle, no snapshot read or commit can
occur at a legacy version through the typed API. Read-only handles refuse a legacy store
(`assertCurrentSchema`, `:867-870`).

**Gaps.**

- SVM-02: `backfillStateHashes` (`:972-995`) hashes whatever parses and never runs
  `assertStateInvariants`; `backfillOpeningStates` (`:937-969`) writes the earliest snapshot as
  the trusted opening after shape-only parsing. A tampered-but-parseable legacy row becomes
  trusted.
- SVM-01: nothing asserts that `MIGRATIONS` versions are contiguous `1..N` in order, yet
  `latestVersion` and the `>= 5`/`>= 10` feature gates assume it.

**Test evidence.** `tests/unit/persistence/run-store.test.ts:113` migrates versions 1, 2 and 4
only; versions 3 and 5-9 (the backfill and gate versions) are not exercised (SVM-04).

**Verdict.** The gate works; the migration contents are less verified than the gate.

## Stage 4 - Future-store probe

**What the code does.** Writable: `migrate` throws
`run store schema ${version} is newer than supported schema ${latestVersion}`
(`run-store.ts:823-828`). Read-only: `assertCurrentSchema` throws the same for
`version > latest` and `must be migrated` for `version < latest` (`:859-872`).

**Test evidence.** `tests/unit/persistence/run-store.test.ts:282-293` opens a `user_version =
999` database and expects the writable rejection; the read-only future path is not tested
(SVM-04).

**Gap (SVM-06).** In the writable path the WAL and `synchronous` pragmas execute before
`migrate` rejects (`run-store.ts:303-311`), so opening an unsupported store mutates its journal
mode and sidecar files even though the open then fails.

**Verdict.** Rejection works on both paths; the writable rejection is not side-effect free.
