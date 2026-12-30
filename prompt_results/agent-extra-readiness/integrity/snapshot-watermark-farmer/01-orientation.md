# 01 — Orientation

## Stage question

Before a commit, do observation tools surface the current watermark / append
cursor so an agent can reason about commit progress?

## What the docs say

`lat.md/persistence-formats.md#Snapshot storage module` describes
`readWatermarks`/`writeWatermarks` as the per-run append cursors and says the
legacy full scan is gated on migration v5. `lat.md/persistence.md#Run store`
states that v5 adds append watermarks. `lat.md/provenance-integrity.md#Snapshot
integrity` describes replay integrity as hash-verified snapshot parsing. None of
these docs claim the cursor is published on the observation surface.

## Source trace

| Symbol | Location | Live-caller chain |
|---|---|---|
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | `get_observation` handler `src/farmbench/tools/registry/observe.ts:328` → `buildObservation(state, {...})` (line 350) |
| `Observation` shape | `src/farmbench/engine/observe.ts:3859` | returned by the handler; carries `clock`, `stateHash`, `activity.postings`, `activity.events`, no durable cursor |
| `SessionPersistence` | `src/farmbench/runner/dispatcher.ts:231` | `store: Pick<RunStore, 'commitPhase' \| 'checkpointRun' \| 'truncateRunAfter'>` — does **not** include `readAppendWatermarks` |
| `get_observation` | `src/farmbench/tools/registry/observe.ts:328` | `buildObservation`; the observation has `activity.postings` for the *current day only* (`DayPostingObservation`), not a durable append cursor |

`readWatermarks`/`readWatermarksOrNull` (`src/farmbench/persistence/snapshot-storage.ts:114,126`)
are not referenced by `buildObservation` or by any tool handler.

## Runtime probe (`--seed 1`)

From `probes/probe-watermark.seed1.out`:

- `orientation.getObservationCode = OK`
- `orientation.toolNamesMatchingCursorSurface = []` — no registered tool name
  matches `watermark|cursor|snapshot|replay|checkpoint|append`.
- `orientation.watermarkFieldsInObservation = false` — the serialized
  observation contains no `watermark` key.
- `orientation.watermarksAtCreate = { postingCount: 1, eventCount: 0 }` — the
  cursor exists in SQLite at run creation, but the agent cannot see it.
- The only `cursor` token in tool schemas is a memory-search pagination argument
  (`src/farmbench/tools/registry/memory.ts:234`), unrelated to the append cursor.

## What works

- The agent does see a per-day posting/event view (`observation.activity`) and
  `stateHash`, so it can read the current state projection.
- `get_observation` is reachable and returns `OK` in the probe.

## What is broken or missing for an AI agent

- **F1 (High):** the append cursor is invisible to the agent. There is no
  read-only cursor tool, no cursor field on `Observation`, and the dispatcher
  session cannot even read it because `SessionPersistence.store` omits
  `readAppendWatermarks`.
- This blocks the prompt's stage 1 and makes the prompt's stage 2 unreachable
  from the public tool surface: the agent cannot distinguish "no new rows" from
  "commit did not persist".

## Fix

1. Widen `SessionPersistence.store` (`src/farmbench/runner/dispatcher.ts:231`) to
   include `readAppendWatermarks`.
2. Add a read-only tool (e.g. `get_commit_cursor`) in
   `src/farmbench/tools/registry/observe.ts` that reads
   `session.persistence?.store.readAppendWatermarks(runId)` and returns
   `null` when there is no persistence (never fabricate a zero cursor).
3. Optionally surface the same values on `sessionOperatorTelemetry` for audit
   traces. Keep it out of the hashed `FarmState` so state hashes do not change.

