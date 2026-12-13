# Stage 7 - Enabling-tool survival

Does the tool named by a deadline still appear in the text tool line?

## Contract

`lat.md/providers.md#Agent observability`: enabling tools lead the 200-name
slice and a dropped count cannot hide an unreachable remedy.

## What the source shows (verified)

- `visibleToolNames` (`src/farmbench/providers/prompt.ts:326-373`) pushes
  enabling tools from sorted alerts, then all deadlines, then notices, then
  herd care, then expansion tools and levers, then the tail - capped at 200.
- Inside `render`, the tool line is computed from `observationForPrompt`, the
  **untrimmed** ranked observation (`:639-643`), not from the trimmed `view`.
  Trim steps therefore never remove an enabling tool from the text line.
- For alerts dropped by the 25-item cap, `droppedCriticalEnablingTools` is
  recorded on the window (`:900-913`), and the floor payload repeats
  `criticalEnablingTools` (`:420-425`).
- The registry validates every published name
  (`validateRegisteredToolReference`, `src/farmbench/engine/enabling-tool-integrity.ts:151-168`).

## Notes

- **PB-06 (Info)** - the "enabling tool dropped" suspicion is disproven for the text tool line: it is stable across trimming by construction. The only residual loss is inside the observation body, which the floor payload compensates for critical alerts and deadlines.

## Verdict

**Preserved.**
