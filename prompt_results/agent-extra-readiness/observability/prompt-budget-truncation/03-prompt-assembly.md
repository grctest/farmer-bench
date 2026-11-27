# Stage 3 — Prompt assembly

## Question

Does `buildDayPrompt` render alerts, deadlines and the `Available tools:` line *before* any trimming, and is that assembly observable?

## Intended contract (docs)

`lat.md/providers.md#Session loop` (19–23) names `buildDayPrompt` as the assembler; `lat.md/providers.md#Prompt module` (37–41) describes the scaffold, core-tool cheat-sheet, bounded last-five transcript, 200-name tool line and 12k window. `lat.md/tools.md#Observations` (19–25) requires the observation to carry alerts, deadlines, notices, postings, work orders, `pendingInputs`, payable wall and yesterday's result. `lat.md/providers.md#Fidelity and perturbation` (25–29) requires observability/perturbation to be prompt-only.

## What works

- `buildDayPrompt` (`src/farmbench/providers/prompt.ts#buildDayPrompt:190-408`) builds the untrimmed body first: `cachedObservation(...)` → `applyObservability(...)` (216–233), then renders a scaffold containing `FarmBench day …`, the reflection/Night lines, `Available tools: …` (282), the core-argument cheat-sheet (283–288), protocol lines, memory, `Today transcript` (last 5, line 235–245) and `Observation: ${body}` (293). Trimming only happens afterwards in the loop at 381–388.
- The text `Available tools:` line, protocol lines and memory are **outside** the trimmed observation body: trim steps only rebuild `body`, so the enabling-tool line and decision rules survive every trim step.
- `PROMPT_TEMPLATE_HASH` (184–187) and `PROMPT_TEMPLATE_VERSION` (86) pin the scaffold; `window` (393–406) reports `day`, `phase`, `round`, `maxObservationChars`, `maxPromptChars`, `overflow`, `estimatedChars`, optional `toolSchemaChars`/`outputReserveChars`/`trimmedSections`, `observability` and `perturbation`.
- All four seed-1 day-340 deadlines (`insurance:rma:dec10_cutoff`, `tax:estimated:0:360`, `tax:annual:0`, `lease_rent:…`) appear in the assembled prompt text at every budget tested, confirming deadlines are rendered before trimming.

## What is broken or missing for an AI agent

- Assembly is correct but the prompt is deliberately opaque about *why* it shrank: `window.trimmedSections` reports section names ('alerts', 'events', 'yesterday') but not which records were removed. In the critical alert probe the high-severity alert was removed while `trimmedSections` only said `['alerts','events']` — an agent reading the window cannot tell that the most important alert was lost.
- `estimatedChars = prompt.length` (line 390) counts UTF-16 code units, not bytes or tokens; `maxPromptChars` subtracts a token-derived `outputReserveChars` (`CHARS_PER_TOKEN=4`), so the two sides use different units. This can mis-size the window for non-ASCII field text.
- The `render` body cache (`OBSERVATION_BODY_CACHE`, 179–180) keys on observability/perturbation/transcript *lengths* and session transcript length (246–251), not content. A caller that mutates observation content without changing those lengths can receive a stale body from the first `render(observation)` call.

## Fix

1. Add a structured `trimmedRecords` list (ids/severities) to `PromptWindow` so the agent/report can name exactly what was cut, in addition to section names.
2. Size `estimatedChars` and the tool/output reserves in one unit (bytes via `Buffer.byteLength`, or tokens) and document it in `lat.md/providers.md#Prompt module`.
3. Include a content hash (or the serialized body length) in `observationCacheKey` so a changed view cannot reuse a stale rendered body.

## Evidence citations

`src/farmbench/providers/prompt.ts#buildDayPrompt:190-408` (assembly 216–295, trim loop 381–388, window 393–406), `#PROMPT_TEMPLATE_HASH:184-187`, `#OBSERVATION_BODY_CACHE:179-180`, `observationCacheKey` at 246–251; `src/farmbench/engine/observe.ts#buildObservation:667-1347`; seed-1 probe fields `busy.deadlineCount:4`, `busyWindows[*].deadlineIdsInPrompt` (all 4 at every budget).
