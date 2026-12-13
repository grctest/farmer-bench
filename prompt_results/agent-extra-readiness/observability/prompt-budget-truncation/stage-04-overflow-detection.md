# Stage 4 - Overflow detection

Find the point where `estimatedChars` exceeds `maxPromptChars`.

## Contract

`lat.md/providers.md#Session loop` / `#Agent observability`: an overflowing day
must truncate rather than silently send an oversized prompt or abort with zero
provider calls.

## What the source shows (verified)

`src/farmbench/providers/prompt.ts`:

- `maxPromptChars = max(0, maxObservationChars - toolSchemaChars - outputReserveChars)`
  (`:666-672`).
- `rendered.prompt.length` is compared to that budget before each trim step and
  after each applied step (`:866-873`).
- When still over budget and `minPromptChars > 0`, `truncatePromptToFloor` is
  attempted (`:874-897`).
- The window record sets
  `overflow: estimatedChars > maxPromptChars && !truncated` (`:917`).

In `runProviderDay`, `minPromptChars` is the usable floor (4,000 by default,
`session.ts:262,442-447,636`), and an `overflow` window terminates the day with
`CONTEXT_OVERFLOW` **without calling the provider**
(`src/farmbench/providers/session.ts:665-701`). That is a graceful, recorded
failure, not an oversized request.

## Defect

- **PB-02 (Medium)** - when the floor truncation succeeds, the window reports
  `truncated: true` but `trimmedSections` contains only the named trim steps that
  ran before it. The final character-level cut - which can remove the rest of
  the observation body - is not represented, so `trimmedSections` does not
  report exactly what was cut.

## Verdict

**Overflow detection is correct and safely handled; the truncation record is
incomplete.**
