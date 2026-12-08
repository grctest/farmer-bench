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

## Enhancement pass

Re-verified against current source:

- `discoverObservationChars` still returns `degraded: false` for the plain `default` 12k source (`session.ts:339-344`) while `includeToolSchemaChars` is false for `default` and `fallback:*` (`:559-564`); `contextDegraded` is only set from `discovered.degraded` (`:531`).
- `outputReserveChars` still defaults to 0 and `outputTokenReserve` is forwarded only when `maxTokens` is defined (`prompt.ts:669-672`, `session.ts:587-589`).
- The floor-truncation guard and the `overflow` expression are unchanged (`prompt.ts:870-892,912`).
- The alert slice, deadline floor and 8-id caps are unchanged (`prompt.ts:217-223,696-734`).
- Newly established: observation notices are sorted `byId` before the prompt's `slice(-25)` (`observe-views.ts:3495-3542`, `prompt.ts:689-695`), so the trim can drop actionable notices (NEW-01).
- Newly established: `trimmedSections` is pushed for any non-null step, including alert and tool-transcript steps that can leave the render identical (`prompt.ts:696-734,815-822,861-867`; NEW-02).

Corrected: F-12-01's claim that the degradation is recorded - true only for `fallback:*`, not `default`.
Added: NEW-01 (Medium) and NEW-02 (Low).
Could not re-verify: the literal busy-day prompt text and `trimmedSections`, and whether an agent acted on a deadline. Runtime not re-probed; no scripted/`MockProvider` run was authorized.

Grep/read queries used in the pass: `maxObservationChars|toolSchemaChars|outputTokenReserve|contextDegraded` in `src/farmbench/providers`; `noticesDropped|actionableNotices|const notices` in `observe-views.ts`; `transcriptLimit|todayTranscript|trimmedSections|MAX_DROPPED` in `prompt.ts`; `boundToolResultData|decisionCriticalPreview` in `dispatcher-transcript.ts`; reads of `prompt.ts:200-260,275-300,300-490,490-604,590-960`, `session.ts:240-420,500-660`, `observe-views.ts:3240-3270,3370-3440,3480-3550,4085-4120`, `dispatcher-transcript.ts:180-288`.

Evidence classes after the pass: source-verified 6 findings (4 original + 2 new), runtime-probed 0, committed-artifact 0, historical 0.
