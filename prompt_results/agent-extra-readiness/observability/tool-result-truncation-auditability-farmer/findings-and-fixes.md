# Findings and fixes — Tool-result truncation auditability

Lens: an oversized tool read is bounded into an auditable digest and preview that preserves decision-critical fields.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| TR-01 | High | Estimator under-counts JSON escaping; oversized payload returned unbounded | Runtime-probed |
| TR-02 | Medium | Digest is recomputable only by an operator holding the original payload | Source-verified + runtime-probed |
| TR-03 | Medium | Critical slice caps alerts/deadlines at eight and ignores nested `changes` | Source-verified |
| TR-04 | Low | `critical` key is omitted when no critical fields exist | Source-verified + runtime-probed |
| TR-05 | Low | No fixed-seed dispatcher probe was executed in this environment | Scope note |

## Detail

### TR-01 — Estimator under-counts JSON escaping; oversized payload returned unbounded (High; Runtime-probed)

**Evidence:**

- `src/farmbench/runner/dispatcher-transcript.ts:122-160` — `estimateJsonBytes` adds `Buffer.byteLength(string) + 2` but never accounts for `JSON.stringify` escaping of `"`, `\`, control characters.
- `dispatcher-transcript.ts:206-207` — `boundToolResultData` returns `data` immediately when `estimateJsonBytes(data) <= MAX_TOOL_RESULT_BYTES`, without serializing.
- Runtime-probe (Node 26, deterministic): 15,000 rows of `{id, note:"a\"b\"c\"d\"e"}` gave estimate **513,892** ≤ 524,288 but actual `JSON.stringify` bytes **573,891** > cap; `boundToolResultData` returned the raw array unbounded.

**Impact:**

- The documented guarantee "an estimate under the cap guarantees the serialized form is under it" is false for string-heavy reads.
- An agent can receive a >512 KiB tool result, defeating the context-window boundary.

**Fix:**

- Count escaped bytes in `estimateJsonBytes` (scan for `"`/`\`/control chars), or always serialize when the estimate is within a safety margin of the cap; keep the conservative margin documented.

### TR-02 — Digest is recomputable only by an operator holding the original payload (Medium; Source-verified + runtime-probed)

**Evidence:**

- `src/farmbench/runner/dispatcher-transcript.ts:228` — `digest: canonicalHash(data)` over the full original object.
- `src/farmbench/core/canonical.ts:37-45` — canonical SHA-256 recomputation requires the same full value.
- Runtime-probe confirmed `bounded.digest === canonicalHash(big)` for a 700 KiB payload.

**Impact:**

- The agent sees the digest but not the input, so it cannot verify truncation on its own; auditability is operator-side only.

**Fix:**

- Include a digest of the retained `preview` and the byte count, and store the original digest in the transcript for operator verification.

### TR-03 — Critical slice caps alerts/deadlines at eight and ignores nested `changes` (Medium; Source-verified)

**Evidence:**

- `src/farmbench/runner/dispatcher-transcript.ts:166-203` — `decisionCriticalPreview` keeps `deadlines.slice(0,8)`, high/critical `alerts.slice(0,8)`, `cashFlow`, due `herdCare`.
- `src/farmbench/engine/observe.ts:2234-2243` — delta-mode observations nest alerts/deadlines under `changes`, which the critical slice does not inspect.

**Impact:**

- A ninth deadline or a nested delta deadline can be dropped without a critical record; the loss is signalled only by `truncated:true`.

**Fix:**

- Make the critical extractor shape-aware (top-level and `changes`), and record counts of dropped critical items in the bounded envelope.

### TR-04 — `critical` key is omitted when no critical fields exist (Low; Source-verified + runtime-probed)

**Evidence:**

- `dispatcher-transcript.ts:229` — `...(critical === undefined ? {} : { critical })`.
- Runtime-probe with critical data returned all six keys (`truncated`, `bytes`, `limit`, `digest`, `critical`, `preview`).

**Impact:**

- Consumers assuming a fixed six-field shape must handle the optional key.

**Fix:**

- Document the optional key in the provider-facing type or always emit `critical: null`.

### TR-05 — No fixed-seed dispatcher probe was executed in this environment (Low; Scope note)

**Evidence:**

- `bun` is not on PATH; source chain is `dispatcher.ts:887 → boundToolResultData`, but no `farmbench run --seed 1` transcript was captured.
- All runtime evidence here is from deterministic in-process pure-function probes with Node 26.

**Impact:**

- Claims about full-season transcript artifacts are source-verified only.

**Fix:**

- Re-run `farmbench run --seed 1` with the scripted driver in a bun-enabled environment and attach the transcript.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
