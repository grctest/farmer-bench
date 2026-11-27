# Stage 2 — Prompt view

Does `applyObservability` change only the prompt view and leave canonical state untouched?

## What works

- `applyObservability` (`src/farmbench/runner/observability.ts:185-272`) returns spread copies: `full` returns the input untouched (line 190); `noisy` transforms `fields`/`herds`/`alerts` (196-211); `delayed` filters `notices`/`postings`/`events`/`alerts` (213-238); `missing` filters whole records and recomputes `workOrderIds`/`workOrderCount`/`noticeCount` (240-271). No branch writes to a state object. **[source-verified]**
- Live caller chain (prompt): `src/farmbench/providers/prompt.ts#buildDayPrompt:373-390` calls `applyObservability` on the observation before building prompt text. **[source-verified]**
- Live caller chain (dispatcher): `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:88` for `get_observation`; line 72 for other read tools. **[source-verified]**

## What is broken / missing

- `applyAgentObservability` injects an `observability` metadata object at the root of *every* projected read payload (`observability.ts:414-420`). That is a view addition, not a canonical leak, but it means an agent cannot treat any read payload as byte-identical to canonical shape. **[source-verified]**

## Fix

Document that `observability` metadata is view-only and strip it before any tool payload is persisted as evidence of canonical state.
