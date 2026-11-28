# Findings and fixes — post-commit immutability

Severity: **High** = guarantee falsified on a normal path; **Medium** = reachable legacy/edge path or agent-invisible guarantee; **Low** = latent trap / doc drift. Evidence labels: every finding below is `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` claim is made (`bun` unavailable; Node 26 only).

## F1 (Medium) — migrated pre-v10 ledger/event rows are never hash-verified

**Evidence (`source-verified`).** `src/farmbench/persistence/migrations.ts:192-204` (v10) only executes `ALTER TABLE … ADD COLUMN row_hash TEXT` plus dedup indexes — no backfill. `src/farmbench/persistence/run-store.ts#backfillNormalizedRecords` (`:956-972`) inserts rows through `persistLedgerAndEvents` during migration v3, when `readSchemaVersion(db) >= 10` is false (`snapshot-storage.ts:163`), so those rows get no digest. `parseHashedRow` returns decoded data unchanged when `row_hash` is null (`snapshot-storage.ts:238-239`), and the conflict guard skips null digests (`:196-198`, `:215-217`). A same-id rewrite of such a row is therefore accepted.

**Fix.** Add `backfillRowHashes(db)` called from `run-store.ts#migrate` beside `backfillStateHashes` (`:824-829`): for each NULL `row_hash`, `UPDATE ledger/events SET row_hash = sha256HexUtf8(canonicalStringify(decodeJsonArtifact(payload_json, label)))`. In `parseHashedRow` and both conflict branches, treat `row_hash === null` as an error once `readSchemaVersion(db) >= 10`.

## F2 (Medium) — no public tool surfaces immutability metadata

**Evidence (`source-verified`).** `src/farmbench/engine/observe.ts#buildObservation` (~2874 lines) has no row-hash/state-hash/watermark field (grep for `integrity|watermark|stateHash|rowHash` finds none in the observation model). No `get_integrity_status` tool is registered in `src/farmbench/tools/registry/**`. `readWatermarks`/`readLedgerRows`/`readEventRows` (`snapshot-storage.ts:111,267,277`) are store/barrel exports only. Live caller chain is therefore absent from the public tool surface.

**Fix.** Register a read-only tool returning `{schemaVersion, postingWatermark, eventWatermark, stateHash: stateHash(run.state), ledgerEvidenceHashes}` and add an `integrity` field to `Observation` using `src/farmbench/engine/facade.ts#snapshot` (`:385-393`).

## F3 (Low) — pre-watermark rows are skipped by the write-side guard

**Evidence (`source-verified`).** `snapshot-storage.ts:155-160` slices from `watermarks.postingCount`/`eventCount`; the conflict-verification loops run only over `slice(postingStart)` / `slice(eventStart)` (`:184,203`). An in-place rewrite of a row at an index below the watermark is not compared on write (read-side `readLedgerRows` still verifies it if the digest is non-null).

**Fix.** At schema v10+, iterate all postings/events and rely on `ON CONFLICT DO NOTHING` plus digest comparison (the insert is already idempotent), or add a periodic full verification keyed by tick. Add a regression test in `tests/unit/persistence/integrity.test.ts`.

## F4 (Low) — null `state_hash` bypasses snapshot tamper detection

**Evidence (`source-verified`).** `parseSnapshotRow` only compares when `stored !== null` (`snapshot-storage.ts:336-337`); `tests/unit/persistence/integrity.test.ts` source-specifies NULL-hash tolerance (`committed-artifact`). Structural invariants alone cannot detect an in-range value substitution on such a row.

**Fix.** Reject NULL `state_hash` at schema v10+; tag genuine legacy rows explicitly during the v5/v10 migrations.

## Verified working (not findings)

- `persistLedgerAndEvents` throws on same-id rewrites with different content (`snapshot-storage.ts:190-201,209-220`) — enforcement, not logging (`source-verified`).
- `parseSnapshotRow` (`:328-350`) and `parseHashedRow` (`:233-248`) fail reads closed with typed `PersistedDataError`s (`source-verified`; `committed-artifact` in `tests/unit/persistence/integrity.test.ts`).
- Events use the same append/hash/watermark path as postings (`:174-178,203-221`) (`source-verified`).
- Watermark write is inside the `commitPhaseImpl` transaction (`run-store.ts:1150-1168`), so append + cursor advance are atomic (`source-verified`).
- The doc claim in `lat.md/persistence-formats.md#Snapshot storage module` is accurate for fresh v10 stores; the prompt's "advisory seam" suspicion is not source-verified.

## Now-fixed since the prior audit

None for this lens. Current source still contains F1–F4 exactly as stated; no Nov 28 commit touched `migrations.ts`, `run-store.ts`, `snapshot-storage.ts` or the ledger/event observability surface.
