# 4. Overflow detection — estimatedChars vs maxPromptChars

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/providers/prompt.ts:462-471` — `maxPromptChars = maxObservationChars - toolSchemaChars - outputReserveChars`.
- `prompt.ts:644-661` — `estimatedChars = prompt.length`; `window.overflow = estimatedChars > maxPromptChars && !truncated`, with `truncated` set by the floor path.
- `src/farmbench/providers/session.ts:540-572` — overflow pushes a `CONTEXT_OVERFLOW` transcript entry.

## What works

- Overflow is observable in the window record and in the provider transcript.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- Persist the associated `trimmedSections` (PB-01).

