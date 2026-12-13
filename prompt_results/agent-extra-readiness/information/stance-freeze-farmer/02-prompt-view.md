# Stage 2 — Prompt view

Does the stance line enter the model prompt through `buildDayPrompt` without touching
canonical state?

**Yes.**

- `buildDayPrompt(session, round, maxChars, stance = DEFAULT_STANCE, transcript, options)`
  calls `stancePromptLine(stance)` and appends the line to the prompt body
  (`providers/prompt.ts:498`, `559`, `656`). It is also part of the prompt cache key via
  `canonicalHash({…stance: stanceLine…})` when `promptContentHash` is enabled
  (`providers/prompt.ts:591-601`), so two stances cannot share a cached prompt body.
- The caller is `providers/session.ts#runProviderDay`, which forwards
  `options.stance` from `ProviderDayOptions` (`providers/session.ts:620`). Nothing else
  consumes `ProviderDayOptions.stance`: the engine, dispatcher and tools never receive it
  (source scan; `ToolInvocationContext` has no stance, `tools/registry-types.ts:45-54`).
- No `FarmState` field holds it: `runProvenanceFromState` has no stance, and
  `applyRunConfigToState` writes difficulty/observability/perturbation only.

## Second prompt-shaped consumer

`runner/play.ts#playBriefing` renders the same line for the human play CLI
(`runner/play.ts:208`), and `runner/lifecycle-drivers.ts#driverResultProvenance` stores
`stancePromptLine` on `DriverResult` for scripted driver evidence
(`lifecycle-drivers.ts:1269-1281`, type at `270-282`). Neither is a model prompt path;
the driver field has no consumer in `src` (source scan).

## Assessment

The prompt view is the only model-visible surface, and it is a pure string append. The
defect is not leakage but reachability of a *controlled* comparison: the line changes with
the stance, yet no in-repo harness holds the action script fixed while varying it (see
03-persona-runs.md).

**Runtime not re-probed.**
