# Stage 1 — Perturbation contract

Question: does `applyPromptPerturbation` rewrite only prompt text and leave canonical state untouched?

## What works

- `src/farmbench/runner/perturbation.ts#applyPromptPerturbation` takes a string and returns a string: it optionally rewrites the `Available tools:` line, prefixes interface-variant hints, and applies a caller `rewordMap` (source-verified, lines 221–257). It imports only `BatchCall` as a type and touches no state.
- Its live caller is `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 673); the result is prompt text.
- `baseline` returns the input unchanged.

## What is broken or missing

- The `renamed` rewrite only matches a single-line `Available tools: ....` form; every other prompt mention of a tool (argument cheat-sheet, enabling-tool hints from alerts) stays canonical, so the perturbed interface is not uniform (F2).

## Evidence

- Source-verified: `perturbation.ts` lines 212–257; `prompt.ts` line 673.
