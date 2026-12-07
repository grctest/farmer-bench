# Verification - prompt-budget-truncation farmer

## What was verified

- `discoverObservationChars` order: explicit, adapter context*4, 12k fallback, with `degraded` on every fallback (`providers/session.ts:270-345`); the 4,000-char floor (`:256,398-402`).
- Degraded sources set `toolSchemaChars = 0` (`session.ts:559-564`), which feeds `maxPromptChars` (`prompt.ts:668-676`).
- `buildDayPrompt` renders alerts, deadlines and the `Available tools:` line before trimming (`prompt.ts:604-658`).
- Trim order and cuts (`prompt.ts:688-859`); `trimmedSections` recorded per real cut (`:861-867,930`).
- Deadlines are not trimmed and are re-embedded by floor truncation (`:459-468`).
- Enabling tools lead the 200-name slice, built from the untrimmed observation (`:322-366,634-638`).
- `activate_work_order`, `repair_machine`, `get_observation` are registered.
- `transcript.json` is consumed by report/timeline tooling (`cli/commands/report.ts:25`, `timeline.ts:43-58`).

## What was not verified

- No `--seed 1` scripted or MockProvider run, no `transcript.json` artifact captured, no test/check chain (runtime "not re-probed").
- The literal busy late-season prompt text and its `trimmedSections`.
- Whether the agent acted on the deadline (economic/behavioural).
- Where `transcript.json` is written (no writer found in `src/farmbench`).

## Queries used

- `grep discoverObservationChars|buildDayPrompt|trimSteps|trimmedSections|visibleToolNames|maxPromptChars|estimatedChars` in `src/farmbench/providers`
- `grep transcript\.json|contextDegraded|degraded` over `src/farmbench`
- `grep name: 'activate_work_order'|name: 'repair_machine'|name: 'get_observation'` in `src/farmbench/tools`
- reads of `providers/prompt.ts:40-89,205-224,300-379,373-479,480-949`, `providers/session.ts:250-409,550-639`, `runner/dispatcher.ts:940-984`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | busy-day probe outcome |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
