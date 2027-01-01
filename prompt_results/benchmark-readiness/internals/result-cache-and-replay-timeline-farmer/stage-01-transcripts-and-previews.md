# Stage 01 — Transcripts and previews

## Promise

`recordTranscriptEntry`, `currentDayTranscript`, `boundToolResultData` and `MAX_TRANSCRIPT_ENTRIES` / `MAX_TOOL_RESULT_BYTES` cap and hash telemetry honestly.

## Observed

Limits (`src/farmbench/runner/limits.ts`): `MAX_TRANSCRIPT_ENTRIES=5000`, `MAX_TOOL_RESULT_BYTES=524288`, `MAX_ARGS_BYTES=65536`.

- `recordTranscriptEntry` caps the in-memory tail at 5,000 when there is no persistence. Probe inserted 5,007 entries and observed `transcript capped 5000 first tick 7`.
- `currentDayTranscript` slices from the computed day-start tick; on the probe transcript it returned all 5,000 entries because every tick was at/after day start. The formula matches `yearIndex * 365 * PHASES.length + (day - 1) * PHASES.length`.
- `boundToolResultData` on a ~1.57 MB payload returned `truncated: true, bytes: 1568900, limit: 524288`, a string `digest`, a 76-char preview, and no backticks (`preview.includes('`') === false`).
- `estimateJsonBytes` on a true cycle returned `limit + 1` (1001 for limit 1000).

## Verdict

**Works.** Caps, digest, sanitization and cycle handling behave as documented.

## Fix

None.
