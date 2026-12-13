# Stage: replay

Design intent: `lat.md/runner-internals.md#Turn transcripts` says transcript records and bounded tool payloads keep evidence exact and small, and `boundToolResultData` returns `{truncated, bytes, limit, digest, critical, preview}`. The prompt asks that the truncated view is recorded for replay.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | transcript records are returned by the runner and status tools. |
| Reachable | Yes | every dispatcher call. |
| Executed | Yes | `recordTranscriptEntry` appends each turn (`src/farmbench/runner/dispatcher-transcript.ts`). |
| Effective | Yes | large tool results are bounded with a digest and a decision-critical preview (`boundToolResultData`). |
| Observable/recoverable | Yes | `truncated: true` plus `bytes/limit/digest/preview` is persisted (`dispatcher-transcript.ts:261`, `:278`). |
| Settled/durable | Yes | transcript tails are bounded (5,000 in memory, persisted sessions trim on commit). |
| Repeatable/economical | Yes | digest makes the bounded view reproducible. |

## Per-stage trace

- **Turn record:** `recordTranscriptEntry` appends the observation/action/result record.
- **Result bound:** `boundToolResultData` caps at `MAX_TOOL_RESULT_BYTES` (512 KiB) and reserves preview space for critical fields (`decisionCriticalPreview`), per `lat.md/runner-internals.md#Turn transcripts`.
- **Day suffix:** `currentDayTranscript` computes the day offset from the clock ordinal.
- **Prompt view:** the prompt-level truncation is separately recorded on the `PromptWindow` (`src/farmbench/providers/prompt.ts:66-119`, `:932`), so a cut prompt is distinguishable from a cut tool result.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry`, `#boundToolResultData`.
- **Evidence class:** source-verified.

## Notes

Both truncation layers (prompt window and tool result) leave a replayable record: the prompt window carries dropped ids/causes/deadlines/enabling tools, and the tool result carries a digest plus critical preview. No finding in this stage.
