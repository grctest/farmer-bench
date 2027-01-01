# Implementation notes (2026-12-31)

Fixes for `observability/tool-result-truncation-auditability-farmer`. All
findings are implemented and verified; the 2026-12-29 audit documents are kept
as the pre-fix record.

## Source changes

### `src/farmbench/runner/dispatcher-transcript.ts`

- `estimateJsonBytes` tracks the **active recursion path** (a `Set<object>` that
  adds on push and deletes on the pop frame) instead of a permanent `WeakSet`.
  A shared reference (a DAG) is counted once per occurrence; only a true cycle or
  BigInt returns `limit + 1`. Values whose `toJSON` is callable are measured by
  `JSON.stringify(value)`. (F6, F8)
- `decisionCriticalPreview` (F5, F10, F11):
  - reads `readiness.herdCare` as well as top-level `herdCare`;
  - slices paused/stale/near-due `workOrders` (3-day horizon on the payload's own
    `day`/`yearIndex`) with the same 8-record cap and drop ids;
  - publishes `workOrdersOmitted`/`workOrdersTotal`, `noticesOmitted`,
    `alertsOmitted`/`alertsTotal` whenever slices are left out.
- `sliceCriticalRecords`, `CRITICAL_KEY_FIELDS`, `compactCriticalItem(fields)`,
  `compactCriticalSlice(limit, fields)`: the critical preview keeps the
  id-bearing fields (and, for the tightest budgets, an ids-only projection)
  instead of `"N item(s)"`. (F9)
- `boundToolResultData`: the digest is `canonicalHash` of the JSON-clean original
  (`JSON.parse(text)`), with the JSON text as the last resort; it never throws
  out of a read (F1). `canonicalHash` itself was left strict.
- New exports:
  - `boundedResultEvidence(data)` — `{resultDigest, resultBytes, resultLimit}`
    for the transcript entry of a bounded read (F7).
  - `boundConversationEnvelope(meta, data, payload, limit)` — the model-facing
    bound (F2/F3). It emits the same `{truncated, bytes, limit, digest,
    critical, preview}` envelope inside `data`, tries the critical slice from
    fullest to ids-only, and crops only the preview string so the whole message
    fits the message budget. When `data` is already a `boundToolResultData`
    envelope it reuses that envelope's digest/bytes/critical/preview so the
    audit chain is preserved.

### `src/farmbench/providers/conversation.ts`

- `toolResultContent` builds the envelope metadata via `toolEnvelopeMeta`, bounds
  `data` with `boundToolResultData`, and when the serialized payload exceeds
  `MAX_TOOL_RESULT_PREVIEW_CHARS` calls `boundConversationEnvelope` instead of
  slicing the JSON and appending `…[truncated]`.

### `src/farmbench/providers/prompt.ts`

- `PROMPT_TEMPLATE_LINES` gains the read-cap / truncation-envelope orientation
  line (F4).
- `buildDayPrompt`'s `OBSERVATION_BODY_CACHE` key now includes
  `canonicalHash(todayTranscript())` so same-length transcript swaps cannot serve
  a stale body (F12).

### `src/farmbench/tools/registry/observe.ts`

- `get_observation` description now states the 524288-byte cap, the 2000-char
  message budget and the `{truncated, bytes, limit, digest, critical, preview}`
  envelope (F4).

### `src/farmbench/engine/observe.ts`, `src/farmbench/runner/dispatcher.ts`

- `TranscriptObservation` gains `resultDigest`, `resultBytes`, `resultLimit`;
  `invokeToolDispatch` records them via `boundedResultEvidence` when the payload
  was bounded (F7).

### `src/farmbench/persistence/migrations.ts`, `run-store.ts`

- Migration v13 adds `transcript_entry.result_json`; `appendTranscriptEntriesImpl`
  writes `{digest, bytes, limit}` and `listTranscriptEntries` reads it back into
  `PersistedTranscriptEntry.resultDigest/resultBytes/resultLimit` (F7).

### Docs

- `lat.md/runner-internals.md` (Turn transcripts / Observation and result
  caching) and `lat.md/providers.md` (Prompt module / Agent observability)
  updated for the implemented behaviour.
- `docs/reference/tools/*.json` are **not** regenerated (`bun run api:manifest`
  is out of scope). They were already stale for the earlier `get_observation`
  description; `bun run api:check` will report the difference until regenerated.

## Tests

- `tests/unit/runner/tool-result-truncation.test.ts` (new, 10 tests): estimator
  DAG/cycle/`toJSON`, over-cap payload with `undefined` fields, `readiness`
  herd care, work orders + omitted counts, model-facing envelope keeping digest
  and all critical ids, natural seed-1 read through `appendBatchResults`,
  prompt/schema orientation, and the transcript digest on a live bounded read.
- `tests/unit/persistence/transcript-evidence.test.ts`: new test for the
  persisted `resultDigest`/`resultBytes`/`resultLimit` round trip.

## Probes

- New `probes/probe-09-verification.seed1.ts` (+ `.out`/`.err`): estimator, model
  message, orientation, critical coverage and a live over-cap read with a valid
  farm shape (`gridRef.fieldId` updated; the old 3,000-field clone from
  `probe-06` now trips an unrelated `gridRef` invariant added by another audit).
- `probe-07` and `probe-08` were re-run in place (their `.out` files were not
  overwritten); results recorded in `verification.md`.
