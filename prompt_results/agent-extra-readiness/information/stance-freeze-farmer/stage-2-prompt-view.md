# Stage 2 — Prompt view

Does the line enter the model prompt through `buildDayPrompt` without touching canonical state?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `buildDayPrompt` renders the line | `const stanceLine = stancePromptLine(stance)` at `src/farmbench/providers/prompt.ts:557` | source-verified |
| Line appended to prompt text | `src/farmbench/providers/prompt.ts:654` | source-verified |
| Stance flows from session options | `src/farmbench/providers/session.ts:574` passes `options.stance`; option declared `:180` | source-verified |
| Prompt cache keys on stance | `observationCacheKey` includes `stanceLine` only when `promptContentHash` is enabled (`src/farmbench/providers/prompt.ts:587-603`) | source-verified |
| No state write | line is only concatenated into `basePrompt` (`:619-658`) | source-verified |

## Trace

- Tool/schema: prompt assembly.
- Registration/availability: provider day loop.
- Handler: `buildDayPrompt`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: stance line precedes the observation in the prompt.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/providers/prompt.ts#buildDayPrompt`.
- Evidence class: source-verified.

## Result

Pass. Stance reaches only the model view.
