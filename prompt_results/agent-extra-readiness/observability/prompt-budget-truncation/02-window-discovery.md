# Stage 2 - Window discovery

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/providers/session.ts#discoverObservationChars` resolves the observation budget in a documented order (`lat.md/providers.md#Session loop`):

1. an explicit `maxObservationChars`;
2. the adapter's listed `contextTokens` times
   `src/farmbench/providers/prompt.ts#CHARS_PER_TOKEN` (4);
3. a 12,000-character default.

A failed model listing falls back but sets `contextDegraded`, so a report cannot
mistake a fallback for a discovered budget. The usable window is floored at
`MIN_USABLE_PROMPT_CHARS = 4,000` (session.ts), and provider sessions reserve
output tokens by default (an eighth of the window, floored at 512 and capped at
4,096 - CHANGELOG), so input space is not the whole context.

## What is broken or missing

- The fallback 12,000 is a literal, not derived from the model or the observation's actual size; a large-context model that fails listing is treated as small (marked degraded, but the window is still tiny).
- The reservation arithmetic is not published in the prompt window record (`maxObservationChars`/`maxPromptChars` are recorded, but not the output reservation), so a reader cannot reconstruct why the budget is what it is.

## Fix

- Record `contextTokens`, `contextSource` and `reservedOutputTokens` in `PromptWindow`, and prefer a conservative model-context default over the flat 12k when listing fails.
