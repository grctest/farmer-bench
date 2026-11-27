# Findings and fixes — post-commit immutability

Severity scale: **High** = guarantee falsified on a normal path; **Medium** = guarantee false on a reachable legacy/edge path or invisible to the agent; **Low** = latent trap / doc drift. All findings are **source-verified**; no runtime probe was run (bun unavailable).

## F1 (Medium) — migrated pre-v10 ledger/event rows are never hash-verified

**Evidence.** `src/farmbench/persistence/migrations.ts:192-204` (v10) only `ALTER TABLE … ADD COLUMN row_hash TEXT` + dedup indexes; no backfill. `src/farmbench/persistence/run-store.ts#backfillNormalizedRecords` (`:956-972`) inserts rows via `persistLedgerAndEvents` during migration v3, when `readSchemaVersion(db) >= 10` is false (`snapshot-storage.ts:163`), so rows get no hash. `parseHashedRow` returns decoded data unchanged when `row_hash` is null (`snapshot-storage.ts:238-239`), and the conflict guard skips null hashes (`snapshot-storage.ts:196-198`, `:215-217`). A same-id rewrite of such a row is therefore accepted.

**Fix.** Add `backfillRowHashes(db)` called from `migrate()` beside `backfillStateHashes` (`run-store.ts:824-829`): for each null `row_hash`, `UPDATE ledger/events SET row_hash = sha256HexUtf8(canonicalStringify(decodeJsonArtifact(payload_json)))`. In `parseHashedRow` and the conflict branch, treat `row_hash === null` as an error once `readSchemaVersion(db) >= 10`.

## F2 (Medium) — no public tool surfaces immutability metadata

**Evidence.** `buildObservation` (`engine/observe.ts:2280`) has no state/row hash or watermark field; `tools/registry/**` has no `get_integrity_status`; `readWatermarks`/`readLedgerRows`/`readEventRows` are store/barrel exports only (`snapshot-storage.ts:111,267,277`; `run-store.ts:571-576`).

**Fix.** Register a read-only tool returning `{schemaVersion, postingWatermark, eventWatermark, stateHash: stateHash(run.state), ledgerEvidenceHashes}`, and add an `integrity` field to `Observation` using `snapshot(run)` (`engine/facade.ts:385-393`).

## F3 (Low) — pre-watermark rows are skipped by the write-side guard

**Evidence.** `snapshot-storage.ts:155-160` slices from `watermarks.*Count`; the conflict verification loop runs only over `slice(postingStart)` / `slice(eventStart)` (`:184,203`). An in-place rewrite of a row at index < watermark is not compared on write.

**Fix.** When `schemaVersion >= 10`, iterate all postings/events and rely on `ON CONFLICT DO NOTHING` + digest comparison (the insert is already idempotent), or add aperiodic full verification keyed by tick. Add a regression test.

## F4 (Low) — null `state_hash` bypasses snapshot tamper detection

**Evidence.** `parseSnapshotRow` only compares when `stored !== null` (`snapshot-storage.ts:336-337`); `tests/unit/persistence/integrity.test.ts:127-130` relies on this by setting `state_hash = NULL`. Structural invariants cannot detect an in-range value substitution.

**Fix.** Reject null `state_hash` at schema v10+; tag genuine legacy rows explicitly during migration.

## Verified working (not findings)

- `persistLedgerAndEvents` throws on same-id rewrites with different content (`:190-201`, `:209-220`) — enforcement, not logging.
- `parseSnapshotRow` (`:328-350`) and `parseHashedRow` (`:233-248`) fail reads closed with typed `PersistedDataError`s.
- Events use the same append/hash path as postings (`:174-178`, `:203-221`).
- Watermark write is inside the `commitPhaseImpl` transaction (`run-store.ts:1150-1168`), so append + cursor advance are atomic.
- Doc claim in `lat.md/persistence-formats.md#Snapshot storage module` is accurate for fresh v10 stores; the prompt's "advisory seam" suspicion is not source-verified.
