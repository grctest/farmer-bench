# Findings and fixes - tool-result-truncation-auditability farmer

Evidence class for every finding: **source-verified** (file/symbol plus live
caller chain). No dispatcher probe was run in this batch.

---

## TR-01 - Medium - Digest computation throws on JSON-legal but canonical-illegal values

- Location: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
  (`:277-288`, digest at `:282`); `src/farmbench/core/canonical.ts#canonicalHash`
  (`:56-64`), rejection rules (`:98-113,158-185`).
- Live caller chain: `invokeToolInternal` (`src/farmbench/runner/dispatcher.ts:979`)
  -> `boundToolResultData` for every tool result.
- Why: the payload has already passed `JSON.stringify` (`dispatcher-transcript.ts:256-268`),
  but `canonicalHash` rejects values JSON accepts: `undefined` property values
  and functions, `NaN`/`Infinity`, non-plain objects such as `Date`, symbol keys
  (`canonical.ts:98-113,158-185`). If such a value sits in an oversized payload,
  `canonicalHash(data)` throws and the unguarded call fails the tool invocation
  instead of returning `{truncated, bytes, limit, digest, critical, preview}`.
- Exact fix: hash a JSON-safe projection - `const safe = JSON.parse(text)` -
  or fall back to `sha256HexUtf8(text)` with a stated algorithm, and wrap the
  digest in try/catch so bounding can never throw.
- Regressions: positive - an oversized payload containing `NaN`/`undefined`
  still returns an envelope; negative - a plain-JSON payload keeps the same
  canonical digest (canonical key sorting makes the round-trip identical).

## TR-02 - Low - The `critical` slice is unbounded - the envelope can exceed the cap

- Location: `dispatcher-transcript.ts#decisionCriticalPreview` (`:192-250`),
  envelope (`:277-288`).
- Why: up to 8 full alert records (with their `data`), 8 deadlines, 8 herd-care
  entries, cash flow and dropped ids are copied verbatim; there is no second
  `estimateJsonBytes` check on the envelope. A payload with fat critical records
  produces a "bounded" result that is still over `MAX_TOOL_RESULT_BYTES`.
- Exact fix: budget the critical slice structurally - measure it and drop
  records/fields until `estimateJsonBytes(envelope)` is under the cap, keeping at
  least the first deadline and first critical alert.
- Regressions: positive - the envelope is always under the cap; negative - small
  critical slices are unchanged.

## TR-03 - Low - Critical survival is severity-biased; medium alerts are dropped unflagged

- Location: `dispatcher-transcript.ts:215-228`.
- Why: only `high`/`critical` alerts are retained in `critical.alerts`. A
  `medium` alert carrying the only `enablingTool` or a `deadlineDay` not mirrored
  in `deadlines` is dropped without a count or id; the envelope only says
  `truncated: true`.
- Exact fix: retain deadline-bearing alerts regardless of severity (as the
  prompt trim does) and record dropped counts by severity.
- Regressions: positive - a medium alert with a deadline survives; negative - a
  payload without medium deadline alerts is unchanged.

## TR-04 - Low - `estimateJsonBytes` under-counts objects with `toJSON`

- Location: `dispatcher-transcript.ts#estimateJsonBytes` (`:127-181`, object
  branch `:151-168`).
- Why: the estimator walks enumerable own properties, but `JSON.stringify`
  calls `toJSON` first. `new Date()` has no enumerable own properties (counted as
  2 bytes) yet serializes to a ~26-byte quoted string. The documented guarantee
  "estimate under the limit implies serialized under the limit" can fail.
- Exact fix: in the object branch, if `typeof current.toJSON === 'function'`,
  charge `Buffer.byteLength(JSON.stringify(current))` (or return
  `limit + 1` conservatively).
- Regressions: positive - a Date-heavy payload is correctly sized; negative -
  plain objects are estimated as before.

## TR-05 - Low - The digest is not verifiable from persisted artifacts

- Location: `dispatcher-transcript.ts:282`; transcript recording
  (`:104-115`).
- Why: the digest commits to the pre-truncation payload, but that payload is
  discarded once the envelope is returned; the transcript keeps tool calls and
  error codes, not results. An auditor can only recompute the digest by
  replaying the deterministic run.
- Exact fix: persist the digest input (or the full payload) as a bounded
  artifact keyed by the digest, or document that verification requires replay.
- Regressions: positive - an auditor can verify a digest offline; negative - the
  agent-facing envelope is unchanged.

## TR-06 - Info - The 512 KiB limit is not advertised before the read

- Location: `src/farmbench/runner/limits.ts:21-22`; envelope (`:277-288`).
- Why: the cap appears only in the truncation envelope; no tool description or
  prompt line states it, so the agent cannot plan batched reads around it.
- Exact fix: mention the cap in the prompt's tool guidance or the observation
  contract.
- Regressions: none.

## TR-07 - Info - The envelope omits the canonicalization version and the preview is a raw text slice

- Location: `dispatcher-transcript.ts:277-288`;
  `src/farmbench/core/canonical.ts:8,56-64`.
- Why: a verifier must already know `CANONICAL_VERSION` and the
  `farmbench-canonical-json-v1` prefix; `preview` can end mid-token while
  `critical` is structured.
- Exact fix: add `digestAlgorithm: 'farmbench-canonical-json-v1'` and label the
  preview as text (or provide a structured preview).
- Regressions: none.
