# Stage 8 — Evidence and settlement

## Question

Does `transcript.json` show the agent received and acted on the deadline/tool, or was it dropped from the prompt?

## Intended contract (docs)

`lat.md/runner-internals.md#Turn transcripts` (7–11) says `recordTranscriptEntry` appends turn records and `boundToolResultData` caps result size; `#Guards, limits, and validation` (19–23) lists `MAX_TRANSCRIPT_ENTRIES` and `MAX_TOOL_RESULT_BYTES`. `lat.md/cli-commands.md#Replay, timeline, and diff` (19–23) says timeline prints the chronological evidence-linked view. `lat.md/providers.md#Retries, telemetry, and evidence` (31–35) requires every attempt to leave bounded, typed evidence; `lat.md/scoring.md#Failure attribution` (25–28) requires `context_overflow` to stay distinct from harness faults.

## What works

- The per-run artifact is real and consumed: `transcript.json` is read by `src/farmbench/cli/commands/report.ts:25` and `src/farmbench/cli/commands/timeline.ts:38-53` (validates it is an array of timeline entries). The overflow probe wrote `/tmp/opencode/probe-observability-12/transcript.json` with one `CONTEXT_OVERFLOW` entry (`day`, `phase`, `errorCode`, `channel:"none"`, `toolCalls:[]`, `promptChars:10400`, `contextSource:"explicit"`).
- Transcript entries carry prompt fingerprints, prompt template hash, channel, tool-call names and argument digests, failure class and response evidence (`session.ts#TranscriptEntry:63-102`), so a received deadline/tool call would be auditable.
- `invokeTool` records each call through `recordTranscriptEntry` after projecting/bounding the result (`dispatcher.ts#invokeTool:851-865`); the seed-1 `get_observation` call returned `ok:true` and produced a data-bearing envelope.

## What is broken or missing for an AI agent

- **No agent receipt or action exists in the overflow case.** The probe shows `requestCount:0`, adapter `invocations:0` and exactly one `CONTEXT_OVERFLOW` entry with `channel:"none"` and `toolCalls:[]`. The deadline and enabling tool were assembled into a 10,400-char prompt and then discarded; the transcript records that the *session* built a prompt, not that the agent ever saw it. There is no evidence field naming which deadline/tool was lost.
- **In the critical-alert trim case the prompt IS delivered but the high alert is not.** At budget 14,500 (`overflow:false`) the transcript would show normal zero/no-op rounds while the `high` alert (`HIGH_CRIT_ALERT_ONLY_MARKER`) is absent from the prompt. Nothing in `window.trimmedSections` or the transcript distinguishes this from a healthy day; the agent cannot act on an alert it never received.
- **Oversized reads hide deadlines.** `boundToolResultData` (`dispatcher-transcript.ts#boundToolResultData:137-153`) replaces a payload over `MAX_TOOL_RESULT_BYTES = 524,288` with `{truncated:true, bytes, limit, digest, preview: text.slice(0,2000)}`. Fixed-seed probe: a 729,761-byte seed-1 day-340 observation (100 long notices) produced `truncated:true`, a 2000-char preview, `deadlineFieldIndex:728,922`, and the first deadline id `insurance:rma:dec10_cutoff` absent from the preview. Because `buildObservation` orders `notices`/`fields` before `alerts`(1338), `deadlines`(1339), `yesterday`(1340) and `activity`(1341), the decision-critical tail is exactly what a leading-character preview omits. The live chain is `invokeTool → invokeToolCore → observationWithSessionContext → boundToolResultData` (`dispatcher.ts:851-853`), so this affects real `get_observation` calls.
- **Oldest transcript evidence can be spliced.** `recordTranscriptEntry` (`dispatcher-transcript.ts:72-86`) calls `session.transcript.splice(0, len - MAX_TRANSCRIPT_ENTRIES)` when `session.persistence === undefined`. Probe: 5001 entries → 5000 retained, `E-0` evicted, `E-5000` last. If the only `activate_work_order`/`repair_machine` call were among the earliest entries, it would vanish from the in-memory evidence (persisted runs skip this splice but rely on `session-commit.ts` slicing instead).

## Fix

1. Add `droppedDecisionCritical` (deadline ids, high-alert ids, enabling tools) to `ProviderDayResult` and to the overflow transcript entry, and require the report/timeline to surface it, so a dropped deadline is explicit evidence rather than an invisible omission.
2. Build the `boundToolResultData` preview from a decision-critical projection (deadlines + high alerts + enabling tools + payable wall) instead of `text.slice(0,2000)`, and include a `deadlines` array in the truncated payload; add a regression test that a truncated observation still exposes its deadlines.
3. Cap non-critical notice/posting message length inside `buildObservation` so a single observation cannot grow past 512KB in normal play.
4. Keep a separate bounded ring of enabling-tool calls (`activate_work_order`, `repair_machine`, `resume_work_order`) that `recordTranscriptEntry` never splices, and document the 5000-entry retention boundary.

## Evidence citations

`src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry:72-86`, `#boundToolResultData:137-153`, `#estimateJsonBytes:96-134`; `src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES:19`, `#MAX_TOOL_RESULT_BYTES:22`; `src/farmbench/runner/dispatcher.ts#invokeTool:851-865`; `src/farmbench/providers/session.ts#TranscriptEntry:63-102`, `#runProviderDay:520-566`; `src/farmbench/engine/observe.ts#Observation:444-612` (field order 1337–1345); `src/farmbench/cli/commands/report.ts:25`, `src/farmbench/cli/commands/timeline.ts:38-53`; seed-1 probe fields `overflow.*`, `bound.truncated:true`, `bound.previewChars:2000`, `bound.deadlineFieldIndex:728922`, `bound.previewHasFirstDeadline:false`, `transcriptCap.firstMarkerEvicted:true`; artifact `transcript.json`.
