# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md`.

Method: source verification plus fixed-seed runtime probes (`--seed 1` short
dispatcher run) and the committed seed-1 reference artifact. Evidence classes:
`source-verified` and `runtime-probed`. See [verification.md](verification.md)
for raw probe outputs.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | Medium | **Docs report the wrong supported schema ceiling.** `lat.md/persistence-formats.md:65` says "The list currently runs from v1 (base tables) to v10"; `lat.md/persistence.md:17` enumerates only v5/v8/v10. `src/farmbench/persistence/migrations.ts#MIGRATIONS` ships 11 entries; `version: 11` adds `transcript_entry.deltas_json`. `expectedSchemaVersion()` returns 11 at runtime (Probe C), so doc-readers believe the ceiling is 10. | Update both docs to include v11 (`transcript_entry.deltas_json`), or replace the enumeration with "the last entry of `MIGRATIONS` is the supported version". |
| F-02 | Medium | **Shipped migration test fixture is red.** `tests/unit/persistence/run-store.test.ts` loop `for (const version of [1, 2, 4])` creates the `ledger`/`events` tables but never inserts rows for the v4 fixture. Since migration 3 is skipped at v4, v10's `backfillRowHashes` cross-check fails: `PersistedDataError: ledger row hashes do not match snapshot content` at `src/farmbench/persistence/run-store.ts:1206`. Reproduce: `bun test tests/unit/persistence/run-store.test.ts -t "migrates schema version 4"`. | In that fixture, when `version >= 3`, insert each `state.ledger.postings` row into `ledger` and each `state.events` row into `events` (mirror `createLegacyStore` in `tests/unit/persistence/migration-verification.test.ts`). Then re-run the suite. |
| F-03 | Low | **AI agent tool surface cannot observe the store schema version.** `readSchemaVersion`/`expectedSchemaVersion` are only consumed by `src/_elysia/app/src/routes/runs.ts:929-930` and the `RunStore` API; no `src/farmbench/tools/registry/**` tool exposes them. An AI agent cannot orient on the schema version or observe a rejection through its public tools. | Add a read-only tool returning `{ schemaVersion: store.readSchemaVersion(), latestSchemaVersion: store.expectedSchemaVersion() }`, reusing the same values as the integrity view. |
| F-04 | Low | **Schema gate is at `openRunStore` only, not per read/commit.** `readSnapshotImpl`/`readLatestSnapshotImpl`/`writeSnapshotImpl`/`commitPhaseImpl` never call `assertCurrentSchema` or `readSchemaVersion` before touching rows; they rely on the single open-time gate. `RunStoreReader` also exposes the raw `db`. Safe today because `snapshot-storage` is imported only by `run-store.ts`, but the contract is gateway-enforced rather than per-call enforced. | Optional defence-in-depth: add a module-private `assertSchemaAtLatest(db)` guard at the top of `readSnapshotImpl`/`writeSnapshotImpl`, or document the open-time gate as the contract and keep snapshot-storage helpers out of the public barrel. |
| F-05 | Info | **Two unrelated `run-store.test.ts` failures** remain on the current tree and are not caused by schema gating: `scores from the immutable opening after snapshot retention prunes it` (NAV 22137700 vs 22178500) and `recovers committed state after a process kill and scores the stop point` (empty stdout). | Out of scope for this prompt; flag to the persistence/scoring owners. |
| F-06 | Info | **Latest-version derivation is duplicated** across `assertSupportedSchemaVersion`, `assertCurrentSchema` and `expectedSchemaVersion` (all use `MIGRATIONS.at(-1)`/`MIGRATIONS[MIGRATIONS.length - 1]`). No drift observed. | Extract one `latestSchemaVersion()` helper used by all three. |

## Working gates (no finding)

- Legacy v4 → v11 forward migration happens on writable open before any snapshot
  read (Probe A).
- Future `user_version = 999` is rejected before any pragma mutates the file,
  writable and read-only (Probe A: `fileUnchanged: true`).
- Read-only open of an unmigrated v4 store is refused (Probe A).
- Persisted state `schemaVersion !== 1` is rejected on read via
  `assertStateInvariants` (`invariants.ts:136`) called from
  `snapshot-storage.ts#parseSnapshotRow` (Probe A).
- The v5 watermark gate cannot be bypassed by a legacy row; watermarks reset to
  0 and rescans are idempotent (Probe B).
- Phase commits after migration succeed and advance the snapshot
  (Probe B/C).

## Implementation status

Implemented and verified on 2026-12-31 against the current tree.

| Id | Status | Files / symbols changed | Test / probe evidence | Behaviour change |
|---|---|---|---|---|
| F-01 | Implemented and verified (already fixed in tree) | `lat.md/persistence-formats.md#Migrations module`, `lat.md/persistence.md#Run store` | Source verified: docs now state `v1` to `v12`, enumerate v11 decision-trace deltas and v12 `phase_journal`; `MIGRATIONS` ships 12 entries and runtime `expectedSchemaVersion()` returns 12. | Documentation now matches the shipped migration table. |
| F-02 | Implemented and verified | `tests/unit/persistence/run-store.test.ts` v1/v2/v4 migration fixture: inserts `ledger`/`events` rows for `version >= 3`, adds the v4 `transcript_entry` schema, uses `canonicalStringify`. | `bun test tests/unit/persistence/run-store.test.ts -t "migrates schema version"` → 3 pass, 0 fail. The full file drops from 3 failures to 2 (the remaining two are F-05, unrelated). | The shipped fixture now represents a real store at that version. |
| F-03 | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`commitIntegrityTool`, `get_commit_integrity` description); `src/farmbench/persistence/migrations.ts#latestSchemaVersion`; `tests/unit/persistence/integrity.test.ts` (`get_commit_integrity` test). | `get_commit_integrity` now returns `schemaVersion`, `latestSchemaVersion`, `schemaCurrent`; test asserts `schemaVersion === latestSchemaVersion === latestSchemaVersion()` and `schemaCurrent === true`. `bun test tests/unit/persistence/integrity.test.ts -t "get_commit_integrity"` → 1 pass. No-store sessions return `schemaVersion: null` and the latest schema ceiling. | The AI agent can now observe the current and latest supported store schema through its public read-only tool surface. |
| F-04 | Implemented and verified | `src/farmbench/persistence/snapshot-storage.ts` (`assertSchemaAtLatest` called from `writeSnapshotImpl` and `readSnapshotImpl`, hence `readLatestSnapshotImpl`); `src/farmbench/persistence/run-store.ts` (`commitPhaseImpl` calls `assertCurrentSchema` before its transaction); `tests/unit/persistence/migration-verification.test.ts` (`snapshot row helpers re-check the schema version per call`). | New test opens a raw `Database` at v4 and a v999 store and asserts both read/write helpers throw (`must be migrated to N before reading/writing a snapshot`, `newer than supported schema`). `bun test tests/unit/persistence/migration-verification.test.ts` → 17 pass, 0 fail. | Defence-in-depth: a raw `Database` can no longer touch snapshot rows at a legacy or future schema even if it bypasses `openRunStore`. |
| F-05 | Out of scope, unchanged (pre-existing, unrelated) | — | `bun test tests/unit/persistence/run-store.test.ts` → 11 pass, 2 fail: `scores from the immutable opening after snapshot retention prunes it` (NAV 22137700 vs 22178500) and `recovers committed state after a process kill and scores the stop point` (empty stdout). These are scoring/CLI behaviours outside the schema-version gate, as the original audit noted. | None. |
| F-06 | Implemented and verified | `src/farmbench/persistence/migrations.ts#latestSchemaVersion`; `src/farmbench/persistence/run-store.ts` (`assertSupportedSchemaVersion`, `assertCurrentSchema`, `expectedSchemaVersion`); `observe.ts` tool. | `bun test tests/unit/persistence/migration-verification.test.ts` includes `latestSchemaVersion matches the last migration entry` → pass. All three store predicates and the agent tool now read one helper. | No behaviour change; single source of truth for the supported ceiling. |

Documentation updated for the implemented surface: `lat.md/persistence-formats.md` (latest-version helper and per-call snapshot schema re-check), `lat.md/tool-catalog.md` and `lat.md/tools.md` (integrity tool reports `schemaVersion`/`latestSchemaVersion`). `lat check md` reports no issues in these files; the repository-wide `lat check` still lists 266 pre-existing unrelated errors.

