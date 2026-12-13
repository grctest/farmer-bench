# Stage 1 - Orientation

Does the agent see the result-size limit and the fact that a read was bounded
before it relies on the data?

## Contract

`lat.md/runner-internals.md#Turn transcripts`: `boundToolResultData` returns
`{truncated, bytes, limit, digest, critical, preview}` under
`MAX_TOOL_RESULT_BYTES = 512 KiB`.

## What the source shows (verified)

- The cap is published in `src/farmbench/runner/limits.ts:21-22`
  (`MAX_TOOL_RESULT_BYTES = 512 * 1024`).
- Bounding runs on every tool result in `invokeToolInternal`
  (`src/farmbench/runner/dispatcher.ts:979`).
- When bounded, the envelope states `truncated: true`, the original `bytes`,
  the `limit`, the `digest`, the structured `critical` slice and a text
  `preview` (`src/farmbench/runner/dispatcher-transcript.ts:277-288`).

## Defect

- **TR-06 (Info)** - the limit is not advertised to the agent *before* the
  read: it appears only in the truncation envelope after the fact, and no tool
  description or prompt line states the 512 KiB cap. The agent can discover it
  only by being truncated.

## Verdict

**The fact of bounding and the limit are visible in the result itself; there is
no advance warning.**
