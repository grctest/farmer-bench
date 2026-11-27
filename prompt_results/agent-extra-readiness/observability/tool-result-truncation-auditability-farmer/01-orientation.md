# 1. Orientation — result cap and bounded-read disclosure

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/limits.ts:22-28` — `MAX_TOOL_RESULT_BYTES = 512 KiB`, preview 2,000 chars, critical preview 1,200 chars.
- `src/farmbench/runner/dispatcher.ts:881-887` — projection then `boundToolResultData` before the envelope is returned.
- `lat.md/runner-internals.md#Turn transcripts` documents the bound envelope.

## What works

- The agent receives `truncated`, `bytes`, `limit`, `digest`, `critical`, `preview` when a read is bounded (runtime-probed).

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- Document the optional `critical` key (TR-04).

