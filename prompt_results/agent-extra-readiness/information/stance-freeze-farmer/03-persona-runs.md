# Stage 3 — Persona runs

Question: across stances at `--seed 1`, are the same tools invoked with the same arguments?

## What works

- `src/farmbench/runner/personas.ts#runPersona` drives the public tools through the same dispatcher and returns a `PersonaRunResult`; `PersonaDefinition` carries a declared stance and an `expectedSignature`, so a run is a falsifiable claim (source-verified).
- Because stance is prompt-only and a scripted persona does not read the prompt, the tool sequence is stance-independent for a fixed script/seed.

## What is broken or missing

- `runPersona` has no production caller: it is exported through the public runner surface and used only by tests/scripts (grep over `src/farmbench` finds only its definition). Persona-based separability evidence is therefore produced by hand, never by a season (F2).
