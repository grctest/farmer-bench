# Stage 4 — Dispatcher execution

**Question:** does the canonical call reach `invokeTool` and mutate real farm state?

## What works

- After translation, canonical calls reach `invokeBatch` (`session.ts:844`) → `src/farmbench/runner/dispatcher.ts#invokeTool` → real state mutation; transcript names/arg hashes are canonical (`session.ts:831-845`). Provider schemas and dispatcher admission share the same `availableTools(session)` set (`prompt.ts`, `dispatcher.ts`), so a translated name cannot target a tool that is not phase-available. **[source-verified]**

## What is broken / missing

- No residual defect in the canonical execution path. The `renamed` profile's translated calls reach this stage; the `units` profile can be rejected earlier (F1). **[source-verified]**

## How to fix

- None at this stage; keeping translation ahead of validation would also resolve F1's rejection ordering, but the simpler fix is a schema alias (Stage 3).
