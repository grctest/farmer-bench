# 04 — Event commit

Confirm events, not just ledger postings, are written through the same immutable append path.

**Verdict:** Yes. `persistLedgerAndEvents` writes `state.events` into the `events` table with the same watermark, `ON CONFLICT (run_id, event_id) DO NOTHING`, per-row SHA-256 hash, and post-commit collision guard as ledger postings. Reads verify through `parseEventRow` → `parseHashedRow`.

## Docs that define intent

- [[lat.md/persistence-formats.md#Snapshot storage module]]: `persistLedgerAndEvents` "rejects any post-commit edit to a ledger posting or event".
- [[lat.md/persistence-formats.md#Migrations module]]: v5 adds "posting/event watermarks"; v10 adds per-row hashes.
- [[lat.md/persistence.md]]: "a changed ledger or event row cannot match its per-row hash".

## Implementation (`source-verified`)

In `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`:
- `eventStart = state.events.length < watermarks.eventCount ? 0 : watermarks.eventCount`.
- `INSERT INTO events (run_id, event_id, start_tick, payload_json, row_hash) VALUES (?, ?, ?, ?, ?) ON CONFLICT (run_id, event_id) DO NOTHING`.
- On conflict, re-reads `events` and throws `Error('event ${id} changed after commit')` when the payload string or non-null `row_hash` differs.
- `writeWatermarks` updates both `posting_watermark` and `event_watermark`.
- `readEventRows` (`snapshot-storage.ts:304`) verifies every row via `parseEventRow` → `parseHashedRow`, throwing `ROW_HASH_MISMATCH`.

Events enter `state.events` through the engine (`src/farmbench/engine/events.ts:397,1033`, e.g. `armCatalogEvent` and weather triggering), and are committed by the same `writeSnapshotImpl` call inside `commitPhaseImpl` (`src/farmbench/persistence/run-store.ts:1431`).

## Live-caller chain (`source-verified`)

- Event write: `armCatalogEvent` / event tick → `state.events` → `persistLedgerAndEvents` ← `writeSnapshotImpl` ← `commitPhaseImpl` ← `RunStore.commitPhase` ← `commitSessionPhase` ← `advanceInteractivePhase` (`dispatcher.ts`).
- Event read: `readEventRows` ← `RunStore.readEventEvidence` (`run-store.ts:651`) — current callers are the web route (`src/_elysia/app/src/routes/runs.ts:718,750`) and `listEventEvidenceWithSeq` (`cli/commands/timeline.ts:38`). No agent tool calls it (see `01-orientation.md`).
- The public event read tool `get_events` (`src/farmbench/tools/registry/events.ts:49`) returns the in-memory `state.events`, not the verified persisted rows.

## Runtime evidence (`runtime-probed`)

`probes/probe-postcommit.seed1.ts` (seed 1):
- Armed a catalog event through the public tool `arm_disaster_campaign` (`eventId: 'drought'`, `startDay: 3`) → `code: "OK"`, `eventsAfterArm = 1`.
- After 3 `end_phase` commits: `eventsAfter = 1`, `eventRows = 1` (the event was appended through the same commit path).
- Tampering the persisted event payload in SQLite → `readEventEvidence` threw `ROW_HASH_MISMATCH` (`blocked: ROW_HASH_MISMATCH`).
- Replay read returned 1 verified event row.

## What is missing / risky

- Same watermark blind spot as ledger postings (F1): editing an event below `event_watermark` and re-committing is not detected by `persistLedgerAndEvents`.
- Event tamper evidence is not agent-observable: `get_events` reads live state, not verified rows (F2).

## Fix

- Extend the prefix-consistency check in `persistLedgerAndEvents` to events (see `findings-and-fixes.md` F1).
- If/when an agent-visible `get_ledger`/`get_integrity_report` is added, include verified event rows from `readEventEvidence` so the agent can observe the same tamper evidence the operator sees.
