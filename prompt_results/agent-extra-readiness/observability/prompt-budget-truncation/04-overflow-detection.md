# Stage 4 - Overflow detection

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The trim loop stops as soon as `rendered.prompt.length <= maxPromptChars`
  (prompt.ts:874-877), so steps are applied only while over budget, in order.
- The window records `maxObservationChars`, `maxPromptChars`, `estimatedChars`,
  `overflow: estimatedChars > maxPromptChars && !truncated` and
  `trimmedSections` (prompt.ts:920-945), so the caller can tell whether the final
  prompt still exceeds the budget after the floor cut failed or was unavailable.
- A floor cut is attempted only when `minPromptChars` is supplied and positive
  (prompt.ts:885-890), using `Math.max(maxPromptChars, floor)`.

## What is broken or missing

- `overflow` can be true while the prompt was actually trimmed to the floor - the flag is `!truncated`, so a successful floor cut reports `truncated: true` and `overflow: false` even if the resulting prompt is still longer than `maxPromptChars` (the floor can exceed the budget). The semantics are subtle and not described in the window type.
- There is no `overflowChars` (how far over), so severity is not visible.

## Fix

- Report `overflowChars = max(0, prompt.length - maxPromptChars)` and `truncated` separately, and define `overflow` as `overflowChars > 0`.

Note: `maxPromptChars` is derived from the discovered observation budget plus the
non-observation template overhead (the observation budget itself is
`maxObservationChars`); the exact arithmetic lives in `session.ts` and was not
re-derived here.
