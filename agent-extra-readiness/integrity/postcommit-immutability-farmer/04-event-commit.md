# Stage 4 — Event commit

## Question

Are events, not just ledger postings, written through the same immutable append path?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module:47` says `persistLedgerAndEvents` appends "ledger/event" rows beyond the per-run watermark and rejects post-commit edits to either. `lat.md/events-markets.md#Events:19-23` says events are rolled, staged, revealed, and scored, with all randomness stream-addressed so replays are exact. `lat.md/state-seams.md#Field and records:9-11` places events in the record-state seam.

## What works

- Events use the same insert/conflict guard as postings: `snapshot-storage.ts#persistLedgerAndEvents:160-189` prepares `INSERT INTO events (run_id, event_id, start_tick, payload_json) ... ON CONFLICT (run_id, event_id) DO NOTHING`, reads the existing payload on conflict, and throws `event ${id} changed after commit` (line 186) if it differs.
- The engine appends events rather than rewriting them: `engine/events.ts:210` returns `events: [...state.events, ...triggered]` inside `createEventSystem`'s tick system (`events.ts:84-210`). No repository producer replaces committed events in place.
- `events-guard.ts` confirmed the path end-to-end: a synthetic event injected into `state.events` was written to the `events` table with a canonical `payload_json` containing id, eventId, day/phase/tick, severity, and affected systems; the watermark rose to `{postingCount:1, eventCount:1}`.
- Fixed-seed season evidence: `full-year-v2.ts` recorded 3 seeded events (`EV-0-22-night-forage_failure`, `EV-0-201-night-breakdown`, `EV-0-226-night-theft`) with `dbEventRows:3` and non-empty canonical payloads (lengths 236/261/201). `replay-check.ts` found all 3 events in every retained frame and in `readLatestSnapshot`.
- `get_events` is reachable and returned the 3 events (`full-year-v2.ts: getEventsOk:true, getEventsCount:3`).

## What is broken or missing for an AI agent

- **Events get even weaker protection than postings.** The `events` table (`migrations.ts:39-46`) has no hash column (`events-guard.ts: eventTableHasHashColumn:false`), and `events-guard.ts` showed an in-place edit of a committed event with unchanged length -> `threw:null` with the old payload left in the table. The same watermark blindness as F2 applies via `eventStart` (`snapshot-storage.ts:151-152,178-189`).
- **No read path verifies durable event rows.** After directly tampering with the committed `events.payload_json`, `events-guard.ts` observed `readRunThrew:null` and `replayThrew:null` — the same silent acceptance as ledger rows.
- **The agent reads a different source.** `registry/events.ts:64` publishes `state.events` (the in-memory snapshot), not the verified `events` table, so a tampered durable event is invisible to `get_events`.
- **Event integrity metadata is absent.** `DayEventObservation` is a Pick of id/eventId/name/phase/severity (`observe.ts:356-360`); no hash, startTick, or verification flag is published.

## Fix

1. Apply the F1/F2 fixes symmetrically: add `row_hash` to `events`, compute it in the insert at `snapshot-storage.ts:160-162`, and verify every stored event on every commit and read instead of relying on `eventStart`.
2. Change `registry/events.ts#get_events` to read verified rows from the new `RunStore.readEventRows` (or annotate each in-memory event with its verified hash) and return a `verified` flag plus `startTick`.
3. Extend `DayEventObservation` with `id`, `startTick`, and a verified marker so the agent can distinguish a committed event from an advisory notice.

## Evidence citations

`src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents:134-198` (event statements `:160-189`, watermark `:151-152`), `src/farmbench/persistence/migrations.ts:39-46`; `src/farmbench/engine/events.ts#createEventSystem:84`, append `:210`; `src/farmbench/tools/registry/events.ts:22,64`; `src/farmbench/engine/observe.ts#DayEventObservation:356-360`; probes `events-guard.ts` and `full-year-v2.ts`.
