# Stage 3 — Digest and preview

## Scope

Does the truncated result carry `truncated`, `bytes`, `limit`, `digest`, `critical` and `preview`, and does the digest verify?

## Contract

`lat.md/runner-internals.md#Turn transcripts`: "`boundToolResultData` returns `{truncated, bytes, limit, digest, critical, preview}` under `MAX_TOOL_RESULT_BYTES` = 512 KiB." `lat.md/runner-internals.md#Observation and result caching`: "`boundToolResultData` then attaches a `canonicalHash` digest so a truncated preview is still auditable against the original payload."

## What works

In isolation, with a JSON-clean over-cap payload (an injected 3,000-field seed-1 observation plus filler), `boundToolResultData` returns exactly the six fields (`probe-01`, `probe-03`):

- `truncated: true`, `bytes: 633,115`, `limit: 524,288`
- `digest`: 64-hex `canonicalHash(original)`; matches both the original and a JSON round-trip of it (`probe-03`)
- `bytes` equals `Buffer.byteLength(JSON.stringify(original), 'utf8')` (`probe-03`)
- `critical` is populated from the real observation (`alerts`, `deadlines`, `cashFlow`; `probe-04`)
- `preview` is capped at `MAX_TOOL_RESULT_PREVIEW_CHARS = 2,000` (`probe-03`)
- Canonical hashing is deterministic across equivalent orderings, so an external verifier holding the original can recompute the digest (`canonical.ts#canonicalHash`).

## What is broken or missing for an AI agent

1. **The digest path throws on real observations (F1, critical).** `boundToolResultData` calls `canonicalHash(data)` (`dispatcher-transcript.ts:570`). Real `get_observation` data has 19 `undefined`-valued optional properties at seed 1, and `canonicalHash` throws `Canonical JSON does not allow values of type undefined` (`canonical.ts:152`); non-finite numbers similarly throw. `probe-06` runs the live path (`invokeTool` → `invokeToolDispatch` line 1092): the oversized read throws instead of returning a digest envelope. The provider loop catches the batch throw and records `agent_failure` / `harness_error` (`src/farmbench/providers/session.ts:1225-1280`), ending the day.
2. **The model-facing conversation cut destroys the preview (F3).** `conversation.ts#toolResultContent` (lines 115-150) re-serializes the whole envelope and cuts it to `MAX_TOOL_RESULT_PREVIEW_CHARS = 2,000` chars, appending `…[truncated]`. For a bounded envelope whose `critical` block fills the budget, `probe-07` shows the 2,043-char tool message ending mid-alert (`…"message":"critica…[truncated]`): the `CRITICAL:` preview line is never reached and the deadline list is dropped from the payload. The digest survives because it precedes `critical` in the object literal.
3. **Normal reads bypass the whole envelope (F2).** A day-1 seed-1 `get_observation` is 100,625 bytes — under the cap — so `boundToolResultData` returns it untouched. `toolResultContent` then cuts it at 2,000 chars: `probe-08` shows **0 of 18 alerts and 0 of 7 deadlines** in the model-facing message, no `digest`, no `critical`, no `truncated` field, only the raw `…[truncated]` suffix. Because `alerts` and `deadlines` are emitted near the end of the observation object, a head-slice always loses them.
4. **The digest is not verifiable from persisted artifacts (F7).** `probe-03` shows the digest has no counterpart after the session: `TranscriptObservation` (`src/farmbench/engine/observe.ts:3064`) has no digest/payload field, and the run store persists no tool result envelope. An auditor cannot match `digest` to the original outside the live session (and the original is never written down). The prompt asks that the digest "verify"; recomputation works only while the caller still holds the original object.
5. **The appended preview is a raw mid-JSON slice.** `preview: ${criticalText}${text.slice(0, …)}` (`dispatcher-transcript.ts:573-576`) is not valid JSON and has no end marker after the slice; `probe-03` confirms the tail is the head of the observation JSON. It is only useful as filler, not for field recovery.

## How to fix

- **F1:** In `boundToolResultData`, compute the digest from a JSON-safe value (e.g. `canonicalHash(JSON.parse(text))`) or make digest failure non-fatal: return `{truncated, bytes, limit, preview, reason: 'digest_unavailable'}` instead of throwing. Also make `canonicalHash` skip `undefined` object property values (matching `JSON.stringify`) and map non-finite numbers to `null`.
- **F2/F3:** Stop re-cutting a bounded envelope in `toolResultContent`. Apply the 2,000-char budget inside `boundToolResultData` (already done for `preview`), and have `toolResultContent` emit the envelope fields whole or apply a structure-aware cut that always preserves `truncated`, `bytes`, `limit`, `digest`, and a bounded `critical` block. For the normal over-2,000-char case, wrap it as `{truncated:true, bytes, limit, critical, preview}` using the same helper, so alerts/deadlines at the tail survive ahead of filler.
- **F7:** Add `{resultDigest, resultBytes, resultLimit}` to the `TranscriptObservation` recorded by `recordTranscriptEntry` (`dispatcher.ts:1101`) so the digest is persisted and externally checkable. Do not persist raw payloads.
- Add a regression test that feeds `boundToolResultData` a real `get_observation` shape over the cap (including `undefined` optional fields) and asserts the envelope is returned, not a throw.

## Evidence

- `probe-03-digest-preview.seed1.ts` / `.out` — field presence, digest verification, retention checks, undefined throw.
- `probe-06-overcap-live.seed1.ts` / `.out` — live over-cap throw.
- `probe-07-conversation-cut.seed1.ts` / `.out` — envelope cut at 2,000 chars.
- `probe-08-natural-read-cut.seed1.ts` / `.out` — natural read cut loses all alerts/deadlines.
- Source: `dispatcher-transcript.ts:548-577`, `conversation.ts:115-150`, `canonical.ts:152`, `providers/session.ts:1225-1280`, `dispatcher.ts:1092`.

