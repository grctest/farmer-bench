# Surface - oversized tool-result digests

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Every tool result passes through the dispatcher transcript bounding. |
| Reachable | Yes | `boundToolResultData` (`runner/dispatcher-transcript.ts:253`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Yes | Oversized data becomes `{truncated, bytes, limit, digest, preview}` (`:277-287`). |
| Observable/recoverable | Yes | `digest` is the canonical hash; `critical` keeps decision-critical fields (`:269-282`). |
| Settled/durable | Yes | Transcript rows are bounded by `MAX_TRANSCRIPT_ENTRIES` (`:108-112`). |
| Repeatable/economical | Yes | Byte estimate before stringify (`:254`). |

## Trace

- Tool/schema: tool result envelope.
- Registration/availability: dispatcher transcript path.
- Handler: `boundToolResultData(data)`.
- Engine mutation: none; it only shapes what the agent sees.
- Scheduler/Night caller: each tool call.
- Persisted state/invariants: full data stays in the session/store; the prompt sees a bounded preview.
- Observation/alert: `truncated: true` is explicit, not silent (`lat.md/providers.md` notes no silent truncation).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`, `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES`.
- Evidence class: source-verified.

## Result

Pass. An oversized result containing a tool call is reduced to a string preview plus a digest; nothing in this path parses or executes the preview. The preview can still contain attacker-controlled text, so the residual risk is the model choosing to act on it - addressed by the parser finding F-53-1, not by this truncation path.
