# Stage 3 - Prompt assembly

Confirm `buildDayPrompt` renders alerts, deadlines, and the `Available tools:` line before any trimming.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Alerts in the observation body | Pass | `render` serializes `observationForPrompt` (`prompt.ts:604-658`) |
| Deadlines in the observation body | Pass | same; `deadlines` is part of `Observation` |
| `Available tools:` line | Pass | `prompt.ts:634-638` |
| Enabling tools front-loaded | Pass | `visibleToolNames` (`:322-366`) |
| Tool line uses untrimmed observation | Pass (protective) | `:634-636` passes `observationForPrompt`, not `view` |
| Alert ranking before render | Pass | `selectPromptAlerts` (`:552-556`) |
| Memory/transcript included | Pass | `:655-657` |

## Trace

- Assembly happens once before trimming: the prompt is the template, day/phase/round line, the `Available tools:` line, the stance line, memory, today's transcript and the serialized observation body.
- `visibleToolNames` orders enabling tools from severity-ranked alerts, then deadlines, then notices, then due herd care, before expansion levers and the generic tail, and caps at 200.
- Because the tool line is built from `observationForPrompt` rather than the trimmed `view`, trimming the observation body cannot remove a tool name that an alert or deadline named. This is why the enabling-tool survival check passes by construction.
- No defect in assembly order.
