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

