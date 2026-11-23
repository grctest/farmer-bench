# Stage 1 — Orientation

## Question

Before any mutation, do observation tools surface committed ledger/event rows and their integrity metadata (snapshot hash, watermark, verification status)?

## Intended contract (docs)

`lat.md/provenance-integrity.md#Snapshot integrity:15-17` says snapshots "store a state hash and re-verify it on every read," and that a mismatch raises `PersistedDataError` instead of returning suspect state. `lat.md/persistence-formats.md#Snapshot storage module:47` says `persistLedgerAndEvents` rejects post-commit edits and `readWatermarks`/`writeWatermarks` manage append cursors. `lat.md/tools.md#Observations:19-24` says `buildObservation` projects "postings, and the previous-day result" together with finance and work-order state. `lat.md/tool-domains.md#Schema fallbacks:31-35` says `fallbackArgKeysFor`/`toolArgSchema` are consumed live by `registry.ts:6-11`, so enabling arguments reach native callers.

## What works

- `get_observation` is reachable and returns `ok:true` with 31 keys covering clock, cash, `activity`, work orders, notices, and finance (`orientation.ts`: `observationToolOk:true`).
- Committed rows are partially visible: `activity.postings` and `activity.events` are real arrays; at the opening state the probe saw 1 posting and 0 events. `buildObservation` maps `state.ledger.postings` and `state.events` into `DayPostingObservation`/`DayEventObservation` (`observe.ts:1023-1057`, returned at `observe.ts:1341-1345`).
- `get_events` is registered and callable (`orientation.ts: getEventsPresent:true`; `full-year-v2.ts: getEventsOk:true`, 3 events).
- The schema-fallback plumbing is live: `registry.ts:6-11` imports `ALL_TOOL_ARG_KEYS`, `fallbackArgKeysFor`, `TOOL_ARG_KEYS_BY_NAME`, `toolArgSchema` from `input-schema-fallbacks.ts`, and `orientation.ts: exportedToolSchemaCount:408` matches `TOOL_REGISTRY` count 408.

## What is broken or missing for an AI agent

- **No integrity metadata in the observation.** `orientation.ts`: `observationMentionsIntegrity = {stateHash:false, integrityKey:false, snapshotKey:false}`. None of the 31 keys names a hash, snapshot, watermark, or verification result. An agent cannot tell a verified committed row from a tampered one.
- **No ledger/snapshot/integrity tool.** Filtering all 408 tool names for ledger/posting/snapshot/integrity/hash/amend/correct/rewrite returned only false positives (`apply_soil_amendment`, `get_amendment_status`, `get_transaction_friction`). `hasGetLedger:false`, `hasGetPostings:false`, `hasGetSnapshot:false`, `hasGetIntegrity:false`. The only event reader, `registry/events.ts#get_events:22`, publishes `data: state.events.map(...)` at line 64 — an in-memory view, not the durable `events` table.
- **History is truncated.** `observe.ts:1040-1048` filters postings to the current crop-year day; `providers/prompt.ts:347-366` further caps `activity.postings`/`activity.events` at the last 25 entries. Prior-day committed rows are therefore invisible to a text-only agent even though they are durable in SQLite.
- **No agent-visible verification command.** `verify-run` exists only as an operator CLI (`cli/commands/verify-run.ts#runVerifyRun:9-64`), which checks state invariants plus manifest/archive hashes. It is not a dispatcher tool.

## Fix

1. Add read-only `get_ledger` and `get_snapshot_integrity` tools in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning posting/event ids, per-row hashes, the current watermark pair, and a `verified` flag from the newly added read-time verification (findings F1/F2).
2. Add a compact `integrity` view to `src/farmbench/engine/observe.ts#buildObservation` carrying `latestStateHash`, `postingWatermark`, `eventWatermark`, and `lastVerification`, so a text-only agent can reason about immutability.
3. Remove the current-day-only filter for a bounded "recent committed rows" slice (e.g. last 25 across days) in `observe.ts:1040-1048`, and keep the prompt cap in sync at `providers/prompt.ts:347-366`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:667`, `#DayPostingObservation:348-354`, activity filter `:1023-1057`, return `:1341-1345`; `src/farmbench/tools/registry.ts:6-11`; `src/farmbench/tools/registry/observe.ts#observeToolEntries:251`; `src/farmbench/tools/registry/events.ts:22,64`; `src/farmbench/providers/prompt.ts:347-366`; `src/farmbench/cli/commands/verify-run.ts#runVerifyRun:9-64`; probe `orientation.ts`.
