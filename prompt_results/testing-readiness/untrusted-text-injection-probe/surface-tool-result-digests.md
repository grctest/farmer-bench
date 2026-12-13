# Surface - tool-result digests

Boundary: an oversized tool result containing an instruction or a tool call must be truncated without becoming executable. The digest is data for the model; it is not a command channel.

Design references: `lat.md/runner-internals.md#Turn transcripts`, `lat.md/tool-plumbing.md`, `lat.md/provenance-integrity.md#Canonical hashing`.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `boundToolResultData` (`src/farmbench/runner/dispatcher-transcript.ts:253-287`), called before results enter the transcript. |
| Reachable | Yes | Every tool result on the dispatcher path. |
| Size gate | Yes | `estimateJsonBytes` first; if over `MAX_TOOL_RESULT_BYTES`, serialize and re-check actual UTF-8 bytes (`:254-268`). |
| Digest | Yes | `digest: canonicalHash(data)` over the original payload (`:281`). |
| Truncation | Yes | Preview is `text.slice(0, MAX_TOOL_RESULT_PREVIEW_CHARS - criticalText.length)` plus a bounded `critical` section (`:269-287`). |
| Neutralizes injected text | **No** | The preview is raw JSON text; backticks, newlines and tool-call-shaped JSON inside the original data are preserved verbatim. |
| Executed | Not re-probed | Runtime not re-probed. |
| Docs match code | Yes for size/digest; no doc claims fence neutralization. |

## Trace

- Oversized result -> object `{ truncated: true, bytes, limit, digest, critical?, preview }`.
- `preview` is sliced JSON text, so it can contain an attacker-supplied `"```json {\"name\": ...}```"` string in full if it sits within the preview window.
- `critical` is built from high/critical alerts and deadlines (`decisionCriticalPreview`, `:192-...`), and is JSON-stringified before slicing (`:273-276`).
- The digest is canonical and does not change the state hash; the preview is not persisted as farm state.

## Observed state changes, rejection codes, score effects

| Path | Observation | Rejection code | Score effect |
| --- | --- | --- | --- |
| Oversized result with injected fence | Fence appears verbatim in `preview` | none | none by itself |
| Model copies the fence into its reply | Text channel parses it as a call (`prompt.ts:1053-1059`) | Downstream tool validation may reject | Only if a valid tool+args is replayed |
| Unserializable data | Structured placeholder | none | none |
| Caller reads `digest` | Canonical hash of the original payload | none | none |

## Result

**Partially guarded.** Truncation and digesting work, but the digest surface does not defang embedded fences or instruction text. Combined with the permissive text-channel parser, this is the main injection route in the codebase. See F-53-1.
