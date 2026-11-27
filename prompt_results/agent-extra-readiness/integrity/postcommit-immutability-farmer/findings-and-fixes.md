# Findings and fixes — post-commit immutability

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe/CLI result that produced the observed result. Probe outputs are summarized in [README.md](README.md). No source, test, or `lat.md/` file was modified by this audit.

---

## F1 — Critical: committed ledger and event rows have no hash and are never verified on read

**File/symbol:** `src/farmbench/persistence/migrations.ts:31-46` creates `ledger(run_id, posting_id, tick, payload_json)` and `events(run_id, event_id, start_tick, payload_json)` with **no digest column**; `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:242-258` verifies only the `state_snapshot.state_json` against `state_hash`.

**Live-caller chain:** write side `run-store.ts#createRun:318-337` / `#commitPhase` → `snapshot-storage.ts#writeSnapshotImpl:64-70` → `#persistLedgerAndEvents:134-198` (inserts at `:154-165`); read side `run-store.ts#readRun:352-385` → `#readLatestSnapshotImpl:261-266` → `#readSnapshotImpl:269-285` → `parseSnapshotRow`, and `#readSnapshotStates:573-598` → `parseSnapshotRow:590`. No method in `RunStore` (`run-store.ts:112-180`) reads the `ledger` or `events` tables; the only SQL against them is in `persistLedgerAndEvents`.

**`--seed 1` probe:** `persistence.ts` updated committed `POST-000001.payload_json` to `{"tampered":true}` and observed `afterLedgerTamper = {readRunThrew:null, replayThrew:null, isPersistedDataError:false}`. `events-guard.ts` did the same to a committed event row: `afterEventRowTamper = {readRunThrew:null, replayThrew:null}`. `events-guard.ts: eventTableHasHashColumn:false`. Contrast the snapshot tamper in the same probe, which correctly threw `PersistedDataError/STATE_HASH_MISMATCH`.

**Impact:** the durable normalized audit trail — the very rows the docs call tamper-evident — can be rewritten in place with no error, log, or notice. "Every publication claim can be re-derived from bytes" (`lat.md/provenance-integrity.md#Provenance and integrity:5`) is false for postings and events.

**Fix:** (1) add `row_hash TEXT NOT NULL` to both tables in a forward migration in `migrations.ts#MIGRATIONS` with a backfill; (2) compute `sha256HexUtf8(canonicalStringify(payload))` in the inserts at `snapshot-storage.ts:154-165`; (3) add `verifyCommittedRows(db, runId)` that recomputes every hash and throws `PersistedDataError('ROW_HASH_MISMATCH', …)`, and call it from `readRun`, `readSnapshotStates`, `readLatestSnapshot`, `readOpeningState` and `verify-run.ts#runVerifyRun`.

---

## F2 — High: the documented post-commit edit guard only fires on rollback, not in-place edits

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:141-197` — `postingStart`/`eventStart` are the stored watermarks (`:147-152`), so the equality guard at `:169-176` / `:181-188` only examines rows at or beyond the watermark.

**Live-caller chain:** `writeSnapshotImpl:70` ← `run-store.ts#createRun:335` and `#commitPhase:483,1148`; watermark state via `#readWatermarks:103-118` / `#writeWatermarks:121-132`. Docs claim: `lat.md/persistence-formats.md#Snapshot storage module:47` — "rejects any post-commit edit to a ledger posting or event."

**`--seed 1` probe:** `guard.ts` committed a 1-posting opening state (`watermarkAfterCommit.postingCount:1`), then: case A (edit committed memo, same length) `threw:null`; case B (append new + edit old posting) `threw:null` with `newRowPresent:true` and the old row unchanged; case C (shrink array below watermark) `threw:"ledger posting POST-000001 changed after commit"`. `events-guard.ts: inPlaceEventEdit.threw:null` confirms the same for events.

**Impact:** any in-place mutation of an already-committed posting/event is accepted silently, and the normalized row silently diverges from the authoritative `state_json`. Only a length-shrinking rollback is detected — the opposite of the common tamper shape.

**Fix:** make verification independent of the append cursor — on every commit, compare hashes over the *full* posting/event arrays against stored rows; keep the watermark solely as an insert optimization. Add regression tests asserting all three `guard.ts` cases, and either implement the behavior or weaken the `lat.md/persistence-formats.md` claim.

---

## F3 — High: no tool or observation surfaces committed history or integrity metadata

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` — the 31-key `Observation` has no hash/snapshot/integrity field; `#DayPostingObservation:348-354` and `#DayEventObservation:356-360` publish no hash or verification status. `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (408 entries) has no ledger/snapshot/integrity tool.

**Live-caller chain:** `buildObservation` ← dispatcher `get_observation` handler (`tools/registry/observe.ts#observeToolEntries:251`) and `providers/prompt.ts#buildDayPrompt`; fallback schemas from `input-schema-fallbacks.ts` are live via `registry.ts:6-11` (`toolArgSchema`, `fallbackArgKeysFor`) but contain no ledger/snapshot keys (`ALL_TOOL_ARG_KEYS` has `eventId` only for FARM_EVENT_OFFERS).

**`--seed 1` probe:** `orientation.ts` — `observationKeys` (31 keys), `observationMentionsIntegrity = {stateHash:false, integrityKey:false, snapshotKey:false}`, `ledgerIntegrityNamedTools` = only `apply_soil_amendment`/`get_amendment_status`/`get_transaction_friction`, `hasGetLedger:false`, `hasGetSnapshot:false`, `hasGetIntegrity:false`. `observe.ts:1040-1048` filters postings to the current day; `providers/prompt.ts:347-366` caps the displayed slice at 25.

**Impact:** the agent cannot confirm that its commits are immutable, cannot see a verification verdict, and cannot inspect prior-day committed rows through its own surface. The guarantee is undiscoverable to the persona the benchmark evaluates.

**Fix:** add read-only `get_ledger` and `get_snapshot_integrity` tools to `tools/registry/observability.ts#observabilityToolEntries`, add an `integrity` view to `buildObservation` (`latestStateHash`, `postingWatermark`, `eventWatermark`, `verified`), and expose a bounded multi-day recent-postings slice.

---

## F4 — Medium: `get_events` reads the in-memory event array, not the verified durable rows

**File/symbol:** `src/farmbench/tools/registry/events.ts:22` (`get_events`) publishes `data: state.events.map(...)` at line 64, and `get_events_summary` at `:75-86` uses `state.events` too.

**Live-caller chain:** `registry.ts#TOOL_REGISTRY` → dispatcher `invokeTool` → `get_events` handler; `state.events` originates from `events.ts:210` appends and from replay frames built by `replay-cursor.ts:156`. Nothing reads the `events` table (F1).

**`--seed 1` probe:** `full-year-v2.ts` — `getEventsOk:true`, `getEventsCount:3`, matching the 3 in-memory events; `events-guard.ts` tampered with the durable row and no read threw, so `get_events` would still report the un-tampered in-memory value with no mismatch flag.

**Impact:** an agent querying events through the public surface gets a view that is disconnected from the durable audit row, so it cannot detect post-commit tampering of events.

**Fix:** route `get_events` through the new verified reader (`RunStore.readEventRows`) or annotate each in-memory event with its stored `row_hash` and a `verified` flag; return `startTick` and include a `verificationFailed` field when the table and state disagree.

---

## F5 — Medium: immutability rests on tool absence, with a public mutable DB handle and no typed rejection

**File/symbol:** `src/farmbench/persistence/run-store.ts:113` exposes `readonly db: Database` on the public `RunStore`; `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` has no committed-row-immutability code; `src/farmbench/runner/dispatcher.ts#invokeTool` returns `UNKNOWN_TOOL` for unregistered names.

**Live-caller chain:** `public/persistence.ts:40-44` re-exports `RunStore`, so `db` crosses the public barrel; `orientation.ts`/`full-year.ts` used `TOOL_REGISTRY` + `invokeTool` to enumerate and attempt mutations.

**`--seed 1` probe:** `full-year.ts: mutationAttempts` — `amend_ledger_posting`, `edit_event`, `post_ledger`, `set_snapshot`, `rewrite_posting` all `ok:false`, `code:"UNKNOWN_TOOL"`; `persistence.ts`/`events-guard.ts` successfully used the exposed `db` handle to rewrite committed rows.

**Impact:** no rewrite tool exists today (a passing result for tool-surface immutability), but there is no enforced invariant behind it: a future tool, replay path, or operator using `store.db` can rewrite silently, and the agent gets no policy-specific rejection signal.

**Fix:** keep the `Database` handle private behind explicit read methods; add `COMMITTED_ROW_IMMUTABLE` to `CANONICAL_TOOL_ERROR_CODES` and map it to `rejected` via `toolStatusForCode`; enforce at the storage layer per F1/F2 so the rule does not depend on tool catalog discipline.

---

## F6 — Medium: `verify-run` does not verify the ledger or events tables

**File/symbol:** `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:9-64` — line 22 `store.readRun`, line 28 `assertStateInvariants`, lines 37-43 `verifyRunManifest`/`verifyRunArchiveManifest`; none queries `ledger`/`events`.

**Live-caller chain:** `package.json:scripts['farmbench']` → `cli.ts#runCli` → `runVerifyRun` via `withSingleRun` (`cli/with-single-run.ts#withSingleRun`).

**`--seed 1` probe:** with `POST-000001.payload_json` replaced by `{"tampered":true}` in `persistence.ts`, every public read succeeded; by construction the same store would pass `runVerifyRun`'s three checks (all operate on `state_snapshot`-derived state). The probe recorded `afterLedgerTamper.readRunThrew:null`.

**Impact:** the operator-facing integrity command reports success on a run whose durable ledger/event rows have been altered — the verification surface gives false assurance.

**Fix:** call `verifyCommittedRows` (F1) from `runVerifyRun` before the invariant/manifest checks, include `rowsVerified:true` and row counts in its JSON output, and fail with exit code 1 on `ROW_HASH_MISMATCH`.

---

## F7 — Low: published docs overstate what is enforced

**File/symbol:** `lat.md/persistence-formats.md#Snapshot storage module:47` claims `persistLedgerAndEvents` "rejects any post-commit edit to a ledger posting or event"; `lat.md/provenance-integrity.md#Snapshot integrity:15-17` says hashes are re-verified on every read. The implemented guard is watermark-scoped (F2) and only `state_snapshot` is re-hashed (F1).

**Live-caller chain:** documentation anchors resolved by `lat check` to `snapshot-storage.ts#persistLedgerAndEvents` and `#parseSnapshotRow`; `lat.md/persistence.md#Persistence:3-5` repeats "every phase commit binds state, transcript, and grid truth together" without naming the normalized ledger/event tables.

**`--seed 1` probe:** `guard.ts` case A/B vs case C; `persistence.ts` snapshot-vs-ledger tamper contrast.

**Impact:** downstream agents and maintainers will trust a guarantee that holds only for snapshot rows and rollback-shaped edits.

**Fix:** after implementing F1/F2, update the two anchors with the exact scope (which tables carry `row_hash`, which reads verify, and what happens on mismatch); if not implemented, downgrade the language to "append-only via watermark with conflict-time payload check."

---

## F8 — Low: legacy null snapshot hashes are accepted as valid

**File/symbol:** `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow:250-257` — `stored === null` skips verification and returns the recomputed hash. `src/farmbench/persistence/run-store.ts#backfillStateHashes:920-944` is expected to fill these on migration v5.

**Live-caller chain:** `parseSnapshotRow` ← all snapshot reads (F1 chain); `migrate:799-833` invokes `backfillStateHashes` for v5 only.

**`--seed 1` probe:** no probe produced a null hash because repaired stores migrate cleanly (`replay-check.ts: frameHashesMatch:true`). This is a code-path finding, not an observed failure in the fixed-seed tree.

**Impact:** a migrated or hand-constructed row with `state_hash IS NULL` is returned without any tamper check, widening the F1 gap for legacy stores.

**Fix:** fail closed on null hashes for schema ≥5 (the migration has already backfilled them); allow null only behind an explicit `allowLegacyUnhashed` option used by the v5 migration reader.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Ledger/event rows have no hash and no read-time verification; direct row tamper is silently accepted |
| F2 | High | Post-commit guard is watermark-scoped: in-place edits pass, only rollback-length edits are rejected |
| F3 | High | No tool or observation exposes committed history or integrity metadata to the agent |
| F4 | Medium | `get_events` reads in-memory state, not verified durable rows |
| F5 | Medium | Immutability relies on tool absence; public `db` handle and no typed rejection code |
| F6 | Medium | `verify-run` checks state/manifest/archive but never the ledger/events tables |
| F7 | Low | Docs claim full post-commit rejection that the code does not implement |
| F8 | Low | Null snapshot hashes are accepted without verification |
