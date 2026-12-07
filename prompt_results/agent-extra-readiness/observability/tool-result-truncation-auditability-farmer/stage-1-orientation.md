# Stage 1 - Orientation

Does the agent see the result-size limit and the fact that a read was bounded before it relies on the data?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Cap is published | Pass | `runner/limits.ts:21-22` (`MAX_TOOL_RESULT_BYTES = 512 KiB`) |
| Bounded result is self-describing | Pass | `dispatcher-transcript.ts:277-287` (`truncated`, `bytes`, `limit`) |
| Bound applied to every dispatched result | Pass | `dispatcher.ts:962-968` (`boundToolResultData(projected)`) |
| Agent learns the cap before the first read | Indirect | docs / tool schemas only | source-verified |
| Preview length is disclosed | Implicit | `preview` is shorter than `bytes` | source-verified |

## Trace

- Every tool result passes through `boundToolResultData`. When it is over the 512 KiB cap the agent receives an object whose `truncated: true`, `bytes` (actual serialized size) and `limit` make the loss explicit, so it cannot mistake a preview for the whole payload.
- The cap itself is a published constant, but the agent only sees it in the payload after a read is bounded; there is no proactive "max result size" hint in the tool description. This is acceptable because the marker is unambiguous when it matters.
- No defect in orientation.
