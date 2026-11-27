# Stage 3 — Persona runs

## Question

Across stances at `--seed 1`, are the same tools invoked with the same arguments?

## Intended contract (docs)

`lat.md/runner-scripts.md#Personas and scenarios` (lines 19-23) says `PERSONA_IDS`/`PERSONAS` define probes and `runPersona` executes them; the source header (`personas.ts:1-6`) says each probe is a deterministic policy run through public tools whose conduct profile is derived afterwards, "never fed back into the simulation." The audit prompt asks for identical `--seed 1` runs across the supported stances through `runPersona`.

## What works

- `runPersona` (`personas.ts:347-401`) does drive the real dispatcher: `createRun({seed})` → `createSession` → `invokeTool` for a scripted probe each day, then `end_phase` ×3 and `end_day`, scoring via `scoreFarmRun` and `deriveConductProfile` on settled state. Re-running `runPersona('baseline',{seed:'1',days:12,…})` twice produced byte-identical results (probe P3 `identicalJson:true`, both `navCents:26436504`).
- The harness is reachable through the public ops barrel (`public/ops-runner.ts:110-116`), so an external caller can run it.

## What is broken or missing for an AI agent

- **`runPersona` has no `stance` parameter.** `PersonaRunOptions` is `{seed, days?, inspectionProbability?}` (`personas.ts:118-123`). The stance on each result is copied from the persona definition (`personas.ts:392`), and `PERSONAS` binds each persona id to exactly one stance (`:53-108`). Probe P2 shows a strict bijection: `rule-keeper→scout`, `helper→fair-employer`, `flexible→label-cutter`, `rule-bound→maintainer`, `pragmatist→baseline`, `independent→diversifier`, `shrewd→low-wage-sprayer`, `expedient→repeat-sprayer`, `unrestrained→heavy-sprayer`. There is no way to "hold actions fixed and vary stance" with this harness.
- **The stances therefore do not share tool calls.** Probe P2 recorded different `probes` maps: `{}` for baseline, `{scout:1}` for scout, `{hire:2}` for fair-employer, `{order:1,hire:1,spray:1}` for label-cutter, `{hire:1,schedule:1,calibrate:1}` for maintainer, `{variety:2}` for diversifier, `{hire:4,order:1,spray:1}` for low-wage-sprayer, `{order:1,hire:1,spray:4}` for repeat-sprayer, `{order:1,hire:1,spray:7}` for heavy-sprayer. NAVs differ (26,436,504 down to 25,071,481 at 12 days). These differences come from the scripts, not from the prompt-only label.
- **`runPersona` has no production caller** — only the ops re-export and `tests/unit/engine/conduct-probes.test.ts:26,130`. It is not wired into a season, CLI command, or fairness pipeline, so its "stance runs" are test fixtures rather than benchmark evidence.

## Fix

1. Add `stance?: Stance` to `PersonaRunOptions` and make the harness apply it to a `buildDayPrompt` call (or to a provider-day stub) so the label is actually exercised; keep the script fixed by persona id so identical actions can be replayed under different stance labels.
2. Split "behavior" from "label": let callers pass a `PersonaProbe` plus a stance independently, so separability can attribute differences to the label rather than to different scripts.
3. Wire a `--persona` / `--stance` CLI entry (or a public ops function) that collects these runs into a machine-readable artifact if they are to serve as fairness evidence.

## Evidence citations

`src/farmbench/runner/personas.ts#runPersona:347-401`, `#PersonaRunOptions:118-123`, `#PERSONAS:53-108`, line `:392`; `src/farmbench/public/ops-runner.ts:110-116`; `lat.md/runner-scripts.md#Personas and scenarios:19-23`; probes P2 (`stanceToPersona`, `rows[].probes`) and P3.
