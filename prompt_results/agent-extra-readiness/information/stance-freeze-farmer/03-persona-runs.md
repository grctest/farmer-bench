# Stage 3 — Persona runs

**Question:** across stances at `--seed 1`, are the same tools invoked with the same arguments through `src/farmbench/runner/personas.ts#runPersona`?

## What works (source-verified)

- `src/farmbench/runner/personas.ts#runPersona` (753–811) is a deterministic harness: `createRun({ seed: options.seed })` (765), `createSession(...)` with `inspectionProbability` (767–770), a fixed 365-day default horizon (761), one scripted `probe` per persona (783–785), three `end_phase` calls then `end_day` per day (786–790), then `scoreFarmRun` + `snapshot` (794–795). `PersonaRunResult` (315–326) carries `personaId`, `stance`, `seed`, `navCents`, `outcome`, `conduct`, probes and rejected-call count.
- `PersonaDefinition` (48–54) pairs a persona with a declared stance and a machine-checkable `expectedSignature`, so a persona is a falsifiable behavioral claim (`lat.md/runner-scripts.md#Personas and scenarios`). `expectTypeOf(runPersona).not.toBeAny()` is a compile-time contract (test line 170).

## What is broken / missing for an AI agent — F1 (High)

- `runPersona(personaId, options)` takes **no stance argument**. `#PersonaRunOptions` (293–298) has only `seed`, `days`, `inspectionProbability`. Stance is read from `PERSONA_BY_ID.get(personaId)` and copied onto the result as `stance: persona.stance` (798); it is never passed to `stancePromptLine`, `buildDayPrompt`, `ProviderDayOptions` or `createSession`. The script body (`probe`) is fixed per persona id.
- Consequence: the audit's prescribed experiment — "drive identical `--seed 1` runs through `runPersona` across the supported stances" — is **not expressible**. The ten personas run ten different scripts (`scout`, `fair-employer`, `label-cutter`, …) and carry nine distinct fixed labels; there is no way to hold the script constant and vary only stance. Even if you run every persona at seed `1`, you are changing both actions and label, so a resulting conduct difference cannot be attributed to stance.
- `#runPersona` is exported on the public ops surface (`src/farmbench/public/ops-runner.ts:122`, manifest line 940) but its live callers are only tests: `tests/unit/engine/conduct-probes.test.ts#probe` (21–31) and the 3-year sweep (126), plus `tests/unit/w3-runner.test.ts:90`. There is **no production caller** (no season, CLI, or validity collector) — F2-adjacent.

## Caller chain (exact)

`src/farmbench/public/ops-runner.ts#runPersona` (re-export, 122) ← `tests/unit/engine/conduct-probes.test.ts#probe` (26) and `#runPersona` sweep (126) ← `PERSONA_BY_ID`/`createProbes()[personaId]` (783) → `createSession`/`invokeTool` (767–789) → `deriveConductProfile` (803) → `PersonaRunResult.stance = persona.stance` (798). No edge from stance to prompt or settlement exists in this chain.

## Fix

Add `readonly stance?: Stance` to `PersonaRunOptions`, resolve it as `options.stance ?? persona.stance ?? DEFAULT_STANCE`, and thread it into a real prompt path (a scripted/mock provider day via `ProviderDayOptions.stance`) while keeping the probe script fixed. Alternatively, publish a separate stance-sweep harness that runs one fixed action script under each `STANCES` value at a common seed, and have the separability collector call that. Wire a production caller (season validity assembly) so the evidence is not test-only.

*Evidence: source-verified; committed test assertions used only as historical context. No runtime probe was run.*
