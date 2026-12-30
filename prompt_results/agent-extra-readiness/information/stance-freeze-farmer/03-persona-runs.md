# Stage 3 — Persona runs

**Question:** across stances at `--seed 1`, are the same tools invoked with the
same arguments?

## Source trace

- `src/farmbench/runner/personas.ts#PERSONAS` (line 65) defines 10 personas;
  each pairs a `stance` with its **own fixed action probe** (`PERSONAS` and
  `createProbes()`). Two personas (`scout`, `risk-first`) both use
  `rule-keeper`.
- `src/farmbench/runner/personas.ts#runPersona` (line 768) accepts only
  `{seed, days, inspectionProbability}` (`PersonaRunOptions`, line 294). It
  drives `createSession` + `invokeTool` directly; it never calls
  `buildDayPrompt`, `stancePromptLine`, or `runProviderDay`. The result's
  `stance` field is simply copied from the persona definition (line 817).
- Live callers of `runPersona`: `tests/unit/w3-runner.test.ts`,
  `tests/unit/engine/conduct-probes.test.ts`, and the `public/ops-runner.ts`
  re-export. No production script or season path calls it.

## Runtime evidence (seed 1, 2 days)

`probes/probe-05-persona-runs.seed1.out`:

- 10 personas ran; 9 distinct stances appear (both `scout` and `risk-first`
  carry `rule-keeper`).
- A caller-injected `stance: 'unrestrained'` option on the `baseline` persona
  is ignored: the result still reports `stance: "pragmatist"` and the same
  `navCents` (`22,052,642`) as the plain baseline.
- Resulting separability over the 10 samples: `distinctSignatures: 3`,
  `separabilityPct: 30`, **`separable: false`**.
- `duplicateGroups` includes a 7-sample group
  `[rule-keeper, flexible, pragmatist, independent, expedient, unrestrained,
  rule-keeper]` and a 2-sample group `[helper, shrewd]`.
- Two-day horizon is short: many persona signatures do not fire
  (`signaturePassed: false`), and only `labourWorkers` varies in
  `featureSpread`. The committed 12-day test
  (`tests/unit/engine/conduct-probes.test.ts`) also asserts `separable: false`.

## What works

- Persona runs are deterministic, seed-addressed, and do not feed conduct back
  into the simulation.
- Persona identity and stance are recorded on the result.

## What is missing / broken

- **The harness cannot hold actions fixed while varying stance.** There is no
  stance override, and every persona is a different action script. The prompt's
  required experiment ("identical runs across stances") is not expressible
  through `runPersona`.
- Because `runPersona` never builds a prompt, the persona's stance label has
  **zero effect** on its run; `result.stance` is metadata attached after the
  fact. A change to `STANCE_DIRECTIVES` would alter no persona result.
- The 10-persona matrix is not separable (`separable: false`), so wiring it
  unchanged into V1 would make the fairness gate fail.
- No production caller consumes the persona matrix.

## Fix

- Add `stance?: Stance` to `PersonaRunOptions`; when supplied, use it for the
  result label and (for the prompt-level experiment) run through
  `runProviderDay`/`buildDayPrompt` with the same scripted calls.
- Add a dedicated `runStanceFreezeProbe({ seed, days, actions, stances })` that
  runs one fixed action script across stances through the dispatcher and
  returns conduct + payload hashes per stance, so separability measures the
  label's effect rather than persona differences.
- Only publish a persona-matrix separability verdict once its samples are large
  enough to reach the intended threshold and the personas are distinct at the
  chosen horizon.

**Evidence class:** runtime-probed (seed 1) + source-verified.

