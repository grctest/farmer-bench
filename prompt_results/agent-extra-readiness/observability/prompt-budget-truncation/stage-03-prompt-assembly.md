# Stage 3 - Prompt assembly

Does `buildDayPrompt` render alerts, deadlines and the `Available tools:` line
before any trimming?

## Contract

`lat.md/providers.md#Session loop`: the prompt is assembled from the observation
and session context, then sized to the window.

## What the source shows (verified)

`buildDayPrompt` (`src/farmbench/providers/prompt.ts:494-944`):

- Builds the raw observation (cached by state identity) and applies the
  fidelity transform (`:525-533`).
- Ranks and dedupes alerts with `selectPromptAlerts` (`:238-260,540-545`).
- Renders the scaffold, including
  `Available tools: ${visibleToolNames(...)}` (`:639-643`), memory, today's
  transcript, the previous batch, and `Observation: ${body}` where `body` is
  the serialized observation (`:648-665`). Alerts and deadlines are part of the
  observation body, so they are present before trimming.
- `visibleToolNames` (`:326-373`) orders tools by: enabling tools of
  severity-ranked alerts, then deadline enabling tools, then notice enabling
  tools, then herd-care, then expansion tools and profit levers, then the tail,
  capped at `MAX_PROMPT_TOOL_NAMES = 200` (`:212`).

## Assessment

The assembly order is correct and the tool line is built from the **untrimmed**
ranked observation: inside `render`, `visibleToolNames(session, observationForPrompt, ...)`
is called with `observationForPrompt`, not with the `view` being rendered
(`:639-643`). Trimming the observation body therefore cannot remove an enabling
tool from the text tool line (PB-06, Info).

## Verdict

**Correct.**
