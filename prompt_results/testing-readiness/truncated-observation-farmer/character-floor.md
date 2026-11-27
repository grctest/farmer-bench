# Character floor

**Verdict: GUARDED.** The 12,000-character budget and 4,000-character usable floor are enforced with an explicit truncation marker and a critical payload.

## Design intent

[[lat.md/remediation-state.md#Agent observability]]: "`buildDayPrompt` defaults to a 12,000-character observation budget... On overflow `truncatePromptToFloor` keeps a marker plus at most 8 critical alerts and 5 deadlines, returning `null` only for genuine context overflow." [[lat.md/providers.md#Session loop]]: the usable window is floored at `MIN_USABLE_PROMPT_CHARS = 4,000`.

## Source trace (source-verified)

- `src/farmbench/providers/prompt.ts:350` `maxObservationChars = 12_000` default.
- `src/farmbench/providers/prompt.ts:180-181` `TRUNCATION_MARKER` text; `:303-334` `truncatePromptToFloor(prompt, budget, observation)` builds a `critical` JSON payload containing up to 8 critical alerts (`:310-320`) and 5 deadlines (`:321-328`), checks `budget > critical.length + marker.length + 3` (`:330-331`), and returns `head + marker + critical` (`:332-333`) or `null` for genuine overflow.
- `:627-643` the floor path runs only after the incremental trim steps, using `options.minPromptChars` and `Math.max(maxPromptChars, floor)`.
- `src/farmbench/providers/session.ts:227` `MIN_USABLE_PROMPT_CHARS = 4,000` and the "contextDegraded" marking when a model listing fails ([[lat.md/providers.md#Session loop]]).
- `src/farmbench/runner/limits.ts:22,25,28` tool-result byte cap 512 KiB, preview 2,000 chars, 1,200 reserved for decision-critical fields; `runner/dispatcher-transcript.ts#boundToolResultData` is the boundary.

## Observed state changes / rejection codes (source-derived)

- If trimmed sections fit within 12,000 chars, no floor cut occurs; if not, trim steps remove weather/reputation/yesterday etc. in order, and only then does the hard cut apply.
- A cut prompt still carries the marker, 8 critical alerts and 5 deadlines; a `null` cut means the window cannot hold that payload and is treated as genuine context overflow, not silently emptied.
- No canonical state change. The transcript records the projected prompt fingerprint and window metadata (`providers/session.ts` TranscriptEntry, [[lat.md/providers.md#Retries, telemetry, and evidence]]).

## Assessment

Pass. `needs runtime confirmation` for rendered character counts on a flooded seed-1 state.
