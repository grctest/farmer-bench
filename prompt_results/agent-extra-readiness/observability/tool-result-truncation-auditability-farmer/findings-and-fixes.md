# Findings and fixes

Re-derived on 2026-12-29 for `prompts/extra-prompts/observability/13-tool-result-truncation-auditability-farmer.md` against the current tree plus fixed-seed `--seed 1` dispatcher probes (see [verification.md](verification.md)). Severity is agent-readiness impact: how much a decision can go wrong when a tool read is bounded.

## F1 — Critical — Oversized live read throws while building the digest

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` line 570 (`canonicalHash(data)`), reached from `src/farmbench/runner/dispatcher.ts:1092` (`invokeToolDispatch`), called by `invokeTool` (`dispatcher.ts:961`) and `invokeBatch` (`dispatcher.ts:1806`).
- **What happens:** for an over-cap payload with any `undefined`-valued property (or non-finite number), `canonicalHash` throws (`src/farmbench/core/canonical.ts:152` and `:136`). Every natural seed-1 `get_observation` has 19 `undefined` optional fields (`fields[0].pendingSoilTest`, `infrastructure.machines[].readyTick`, `externalities.neighbours[].lastInteractionDay`, …). `boundToolResultData` has no try/catch around the digest, and `invokeToolDispatch` does not wrap it either. The throw escapes `invokeTool` and is caught only at the provider batch boundary (`src/farmbench/providers/session.ts:1225-1280`), which classifies the day `agent_failure` / `harness_error`. No transcript entry or bounded envelope is produced.
- **Observed (seed 1, injected 3,000-field state):** `probe-06` — `invokeTool(session, 'get_observation', {})` threw `TypeError: Canonical JSON does not allow values of type undefined`; `harnessErrorsRecorded: 0`, `transcriptEntries: 0`. `probe-03` also shows `boundToolResultData` throwing on `{optional: undefined}` and on `NaN`.
- **Fix:** hash a JSON-clean value: `digest: canonicalHash(JSON.parse(text))`; and/or make `canonicalHash` skip undefined object properties and map non-finite numbers to `null` to match `JSON.stringify`. Wrap the digest in a try/catch and return `{truncated: true, bytes, limit, reason: 'digest_unavailable'}` on failure so a read is bounded rather than thrown.
- **Regression test:** feed `boundToolResultData` a real `get_observation`-shaped payload over the cap (with `undefined` fields) and assert `truncated === true` and a string `digest`.

## F2 — High — Normal reads are cut to 2,000 chars with no critical fields and no structured truncation flag

- **Where:** `src/farmbench/providers/conversation.ts#toolResultContent` lines 115-150, called by `appendBatchResults` (`conversation.ts:151`) from `runProviderDay` (`providers/session.ts:1212`).
- **What happens:** a day-1 seed-1 `get_observation` is 100,625 bytes — under `MAX_TOOL_RESULT_BYTES` (524,288), so `boundToolResultData` returns it unchanged. `toolResultContent` then serializes the envelope and slices the first 2,000 chars, appending `…[truncated]`. Because `alerts` and `deadlines` are emitted near the end of the observation object, the model sees neither. There is no `digest`, no `critical` block, no `truncated` boolean or `limit` — only a raw marker.
- **Observed (seed 1):** `probe-08` — `modelFacingMessage.chars: 2043`, `visibleAlertIds: []` (0/18), `visibleDeadlineIds: []` (0/7), `hasDigestField: false`, `hasCriticalField: false`, `hasTruncatedField: false`.
- **Fix:** replace the raw slice with a structure-aware bound. Reuse `decisionCriticalPreview` + a bounded preview string, and put `truncated`, `bytes`, `limit`, `digest`, `critical` ahead of the filler; e.g. call a shared `boundForModel(envelope)` that returns `{ok, code, stateHash, data: boundToolResultData(data)}` and only truncates the preview string. At minimum, emit a structured `{truncated: true, bytes, limit}` wrapper instead of a mid-JSON slice.
- **Regression test:** call `appendBatchResults` with a real 100 KB `get_observation` envelope and assert the tool message contains every critical alert id and deadline id with an `enablingTool`.

## F3 — High — The bounded envelope is itself cut mid-`critical` at 2,000 chars

- **Where:** same `src/farmbench/providers/conversation.ts#toolResultContent` lines 136-150 (`boundToolResultData(result.data)` then `payload.slice(0, MAX_TOOL_RESULT_PREVIEW_CHARS)`).
- **What happens:** even when `boundToolResultData` has produced a valid `{truncated, bytes, limit, digest, critical, preview}`, the outer envelope serialization plus the `critical` array exceeds 2,000 chars. The cut lands inside `critical` (or mid-alert-message), dropping the deadlines and never reaching the `CRITICAL:` preview line.
- **Observed (seed 1, 8 critical alerts + 8 deadlines):** `probe-07` — message ends `…"message":"critica…[truncated]`; `containsCriticalHeader: false`, `containsAllCriticalAlertIds: true`, `containsEnablingTool: true`. Digest survives (it precedes `critical`).
- **Fix:** do not re-cut `boundToolResultData`'s output in `toolResultContent`. Build the tool message from the envelope fields directly and cap only the `preview` string; if a hard 2,000-char model cap is required, use a summary renderer that keeps `digest`, all critical alert/deadline ids, and their `enablingTool`/`deadlineDay` first (same logic as `criticalPreviewText`'s summary branch, but keeping ids instead of `"N item(s)"`).

## F4 — Medium — No orientation tells the agent about the cap or the truncation envelope

- **Where:** `src/farmbench/providers/prompt.ts` `PROMPT_TEMPLATE_LINES` (line 149) and the `get_observation` description (`src/farmbench/tools/registry/observe.ts:328`).
- **What happens:** neither the prompt template nor the tool schema mentions the 512 KiB cap, the `truncated`/`bytes`/`limit`/`digest`/`critical`/`preview` schema, or that reads may be bounded. The description is only "Return the current agent-visible observation."
- **Observed (seed 1):** `probe-01` — prompt has no `truncated` or `524288`; tool schema declares `mode`, `limit`, `cursor`, etc. but no truncation notice; the forced envelope itself does carry all six fields.
- **Fix:** add one prompt template line and extend the description: "Reads are capped at 524,288 bytes. A capped read returns `{truncated, bytes, limit, digest, critical, preview}`; read `critical` first and treat `preview` as filler."

## F5 — Medium — `decisionCriticalPreview` looks for a `herdCare` shape the observation never emits

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview` lines 509-515 (`record['herdCare']`), against `src/farmbench/engine/observe.ts:6499` (`readiness.herdCare`).
- **What happens:** the real observation nests due herd care under `readiness.herdCare`. The extractor only reads top-level `herdCare`, so no herd-care records are preserved by that branch; due feed/water care must survive only if it also appears as an alert (`reserve:feed:H-001` did at seed 1).
- **Observed (seed 1):** `probe-04` — `criticalHasHerdCare: false`; observation keys include `readiness` and no top-level `herdCare`.
- **Fix:** read both: `const herdCare = record['herdCare'] ?? (record['readiness'] as { herdCare?: unknown } | undefined)?.herdCare`. Also add a regression case with a due `readiness.herdCare` entry.

## F6 — Medium — The estimator flags any shared reference as a cycle, so real reads never use the fast path

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes` lines 399-404 (permanent `WeakSet` `seen`), invoked at `boundToolResultData` line 549.
- **What happens:** a repeated object reference (a DAG, not a cycle) returns `limit + 1`. The seed-1 observation shares 86 subtree objects (e.g. `herds[0].welfare` === `herds[0].detail.welfare`), so the 100,625-byte day-1 read estimates as `524,289` and a 68-byte payload with two references also estimates as `524,289`. Every real read therefore falls back to `JSON.stringify` for sizing, contradicting `lat.md/runner-internals.md#Observation and result caching` ("avoids serializing every read just to size it") and pushing normal reads into the F1 digest path.
- **Observed (seed 1):** `probe-02` — `sharedReferenceDag` estimate 524,289 vs actual 68; natural observation estimate 524,289 vs actual 100,625, `returnedTruncated: false`.
- **Fix:** track the active recursion path (`Set<object>` adding on push, deleting on pop) instead of a permanent `seen` set; return `limit + 1` only on a true cycle, and count shared references each time they serialize.

## F7 — Medium — The digest cannot be verified after the session (no persisted original or digest)

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry` (374-385), `src/farmbench/engine/observe.ts#TranscriptObservation` (3064-3077), and the run store — none persist tool result payloads, digests, or `bytes`.
- **What happens:** the prompt's contract says the digest verifies the truncation against the original. Locally it does (`probe-03`: `digestMatchesOriginal: true`, `digestMatchesJsonRoundTrip: true`). But after the call, the original exists only in the live state, the bounded envelope is only in the in-memory idempotency map, and the transcript stores no digest. `probe-03` found no digest in `session.transcript` and no original retained in the session's idempotency map; the run store has no tool-result persistence.
- **Fix:** record `{resultDigest, resultBytes, resultLimit}` on the `TranscriptObservation` in `recordTranscriptEntry` (`dispatcher.ts:1101`), and expose it in the persisted transcript so an external auditor can verify `digest` against a reproduced observation (or at least detect boundary tampering). Keep raw payloads unpersisted.

## F8 — Low — `estimateJsonBytes` can under-count values with `toJSON`

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes` lines 406-416 (`Object.entries`).
- **What happens:** the estimator walks own enumerable keys rather than the serialized representation, so an object with a `toJSON` method (e.g. `Date`) estimates as `{}` while `JSON.stringify` emits a long string. The "estimate under cap ⇒ serialized under cap" guarantee is then not structural. No current observation uses `toJSON`.
- **Fix:** when an object has a callable `toJSON`, measure `Buffer.byteLength(JSON.stringify(value), 'utf8')` for that subtree (or reject such values in observation data).

## F9 — Low — Critical preview summary degrades to `"N item(s)"` and drops ids

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#criticalPreviewText` lines 523-545.
- **What happens:** when the `critical` JSON exceeds `MAX_CRITICAL_RESULT_PREVIEW_CHARS` (1,200), the preview's `CRITICAL:` line replaces each array with `"N item(s)"` and `"number"`, losing the alert/deadline ids and `enablingTool` from the preview string. The top-level `critical` object still holds them (until F3 cuts it in the model layer).
- **Observed (seed 1, 8 large critical alerts):** `probe-04` `hugeCriticalPreview` — `criticalLineChars: 49`, `startsWithSummaryMarker: true`, `summaryMode: true`, `criticalLineHasAlertId: false`; top-level `critical` still retained all 8 alert ids.
- **Fix:** in the summary branch, keep at least `[{id, severity, enablingTool, deadlineDay}]` for the highest-priority entries instead of `"N item(s)"`, and preserve `droppedAlertIds`/`droppedDeadlineIds`.

