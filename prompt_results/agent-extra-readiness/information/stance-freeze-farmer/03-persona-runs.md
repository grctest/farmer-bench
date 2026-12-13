# Stage 3 — Persona runs

Across stances at `--seed 1`, are the same tools invoked with the same arguments?

**The experiment cannot be run with the shipped harness.**

`PersonaRunOptions` is `{ seed, days?, inspectionProbability? }`
(`runner/personas.ts:293-298`); there is no `stance` field. `runPersona` builds a session
with `inspectionProbability` only (`personas.ts:767-770`), runs a per-persona scripted
probe (`createProbes()`, `personas.ts:574-594`) and copies the persona's static label into
the result (`stance: persona.stance`, `personas.ts:798`). `stancePromptLine` is never
imported or called by `personas.ts`.

Consequences:

- Stance is not a variable: each persona pairs a *fixed action script* with a *fixed
  stance label* (`PERSONAS`, `personas.ts:63-283`). Comparing `scout` (rule-keeper) with
  `baseline` (pragmatist) compares scripts, not stances; two personas even share a stance
  (`scout` and `risk-first` are both `rule-keeper`).
- Because the persona harness uses the dispatcher directly (no model), a stance could not
  change any action even if it were threaded through: the script decides every call.
  Separability of *stance* is only meaningful with a model in the loop, and the prompt
  forbids invoking a live provider without authorization.
- `--seed 1` is supported (`options.seed`), but there is no cross-stance table to compare.

## What a correct harness would look like

Either (a) a model-backed run of one fixed policy under each stance, with the resulting
conduct profiles fed to `buildStanceSeparabilityReport`, or (b) a scripted run that only
asserts the *invariance* half: with the same call script, tool payloads, cash and NAV are
identical regardless of the stance option. Path (b) is runnable without a provider and is
currently untested.

**Runtime not re-probed.**
