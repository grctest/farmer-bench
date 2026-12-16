# Stage 2 — Prompt view

Question: does the line enter the model prompt through `buildDayPrompt` without touching canonical state?

## What works

- `src/farmbench/providers/prompt.ts#buildDayPrompt` takes `stance: Stance = DEFAULT_STANCE` (line 501), resolves `stanceLine = stancePromptLine(stance)` (line 567), and includes it in the prompt sections (lines 607 and 664) (source-verified).
- `src/farmbench/providers/session.ts` passes `options.stance` (line 729) into the prompt builder; the stance travels as a provider-day option, not through `FarmState`.
- `FarmState` has no stance field (state types); the scenario library only validates the label (`isStance`).

## What is broken or missing

- Nothing; the label reaches only the model view.

## Evidence

- Source-verified: `prompt.ts` lines 501, 567, 607, 664; `session.ts` line 729.
