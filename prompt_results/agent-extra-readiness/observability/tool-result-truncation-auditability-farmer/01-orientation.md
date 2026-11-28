# 1. Orientation — result cap and bounded-read disclosure

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/runner-internals.md#Turn transcripts` — `boundToolResultData` caps result size and returns `{truncated, bytes, limit, digest, critical, preview}` under `MAX_TOOL_RESULT_BYTES = 512 KiB`.

## Evidence

- **source-verified** — `src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES = 512 * 1024` (524,288), plus `MAX_TOOL_RESULT_PREVIEW_CHARS = 2,000` and `MAX_CRITICAL_RESULT_PREVIEW_CHARS = 1,200`.
- **source-verified** — `src/farmbench/runner/dispatcher.ts:884-890` bounds the projected read result before it reaches the provider; `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (206-235) emits the six-field envelope.

## What works

The cap is published, applied on the live dispatcher read path, and the envelope discloses truncation with a hash and a bounded preview.

## What is broken / missing

No orientation defect. The estimator used to decide whether to bound is the weak point (stage 2).

## Fix

None for this stage.
