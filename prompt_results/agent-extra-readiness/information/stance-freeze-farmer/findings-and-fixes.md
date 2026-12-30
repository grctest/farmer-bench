# Findings and fixes

Re-derived 2026-12-29 for
`prompts/extra-prompts/information/11-stance-freeze-farmer.md`.
Evidence classes: `runtime-probed (seed 1)` (probes under `probes/`),
`source-verified`, and `committed reference (seed 1)`.

## Summary

The **freeze** half of the stance contract holds: at seed `1`, the stance
label changes only the model prompt; tool payload hashes, canonical state,
NAV, cash and outcomes are identical across stances. The **fairness-evidence**
half does not: the separability verdict is never produced, never lands in a
published fairness bundle, and its threshold predicate calls identical conduct
"separable".

## High

### H1 — `stanceSeparability` has no live producer; V1 fails closed on every automated path

- **What:** `buildStanceSeparabilityReport`
  (`src/farmbench/runner/conduct.ts:508`) has no production caller — only
  `tests/unit/engine/conduct-probes.test.ts:99` and the re-export
  `src/farmbench/public/ops-runner.ts:11`. `collectAutomatedValidityEvidence`
  (`src/farmbench/validity/evidence.ts:471`) never emits `stanceSeparability`;
  the season release path (`src/farmbench/season/cli.ts` ~302–330) supplies
  only `v3`/`v6`/`v7`. `evaluateFairness` requires
  `stanceSeparability.separable === true` (`src/farmbench/validity/gates.ts:882–887`,
  `pass` includes it at line 941). A verifier cannot read the verdict because
  nothing writes it.
- **Evidence:** `probes/probe-07-fairness-bundle.seed1.out` shows
  `automatedHasStanceSeparability: false`, V1 `pass: false` with
  `stanceSeparable=not supplied`, and V1 `pass: true` only when a synthetic
  `separability: true` object is hand-supplied.
- **Fix:**
  1. Add `collectStanceSeparabilityEvidence({seed, days, stances})` in
     `src/farmbench/validity/evidence.ts` that (a) runs the freeze probe
     (H2), (b) calls `buildStanceSeparabilityReport`, and returns the report.
  2. Call it from `collectAutomatedValidityEvidence` and from the season
     release block in `src/farmbench/season/cli.ts`, attaching the result as
     `stanceSeparability`.
  3. Add a `PublicFairnessBundle` builder (e.g.
     `fairnessBundleFromSeason(manifests, separability)`) that constructs the
     `v1.models` (`FairnessModelEvidence`) plus `stanceSeparability`, and
     re-export it from `src/farmbench/public/ops-validity.ts`.
  4. Add a test that runs the bundle through
     `validityReleaseReport` and asserts V1 passes with
     `stanceSeparable=true`.

### H2 — `runPersona` cannot vary stance while holding actions fixed

- **What:** `src/farmbench/runner/personas.ts#runPersona` (line 768) accepts
  only `{seed, days, inspectionProbability}` and copies the persona's fixed
  `stance` onto the result at line 817. Each persona is a distinct action
  script (`createProbes()`), so "identical actions across stances" is not
  expressible. `runPersona` never imports or calls `buildDayPrompt` /
  `stancePromptLine`, so the label is inert in this harness.
- **Evidence:** `probes/probe-05-persona-runs.seed1.out`: injecting
  `stance: 'unrestrained'` on the baseline persona returns
  `reportedStance: "pragmatist"` and the identical NAV; the 10-persona matrix
  yields `distinctSignatures: 3`, `separabilityPct: 30`, `separable: false`.
- **Fix:**
  1. Add `stance?: Stance` to `PersonaRunOptions` and use it for the result
     label (`personas.ts:817`).
  2. Add `runStanceFreezeProbe({seed, days, stances, actions})` that runs one
     fixed action list through the dispatcher (and, optionally, a provider
     prompt) for each stance and returns per-stance conduct + payload/state
     hashes.
  3. Base the separability samples on that probe, not on heterogeneous
     personas.

### H3 — Separability threshold misclassifies identical conduct as separable

- **What:** `src/farmbench/runner/conduct.ts:525–538` computes
  `separabilityPct = round(distinctSignatures / samples.length * 100)` and
  `separable = separabilityPct >= SEPARABILITY_THRESHOLD_PCT` (50). Duplicate
  groups are computed but ignored, so two identical conduct profiles labelled
  with different stances give `1/2 = 50%` → `separable: true`, and three
  samples with one duplicate give `2/3 = 67%` → `separable: true`.
- **Evidence:** `probes/probe-06-separability-algorithm.seed1.out`:
  `twoIdentical` → `separabilityPct: 50, separable: true` despite
  `duplicateGroups: [[rule-keeper, unrestrained]]`; `threeWithDuplicate` →
  `67, true`.
- **Fix:** in `buildStanceSeparabilityReport`, compute the groups first and
  require `duplicateGroups.length === 0` (or redefine the verdict as
  `distinctSignatures === samples.length`); add a unit test asserting two
  identical labelled stances produce `separable: false`.

## Medium

### M1 — Season CLI has no live stance default or `--stance` flag

- **What:** `resolveRunSettings` (`src/farmbench/settings.ts:367–379`) defaults
  stance to `pragmatist`, but has no live caller anywhere in `src/` or
  `scripts/`. `src/farmbench/season/cli.ts:238` spreads raw
  `settings.stance`, which is `undefined` unless the undocumented
  `FARMBENCH_STANCE` env var is set; `OrchestrationOptions` then omits
  `stance`, so `buildDayPrompt` falls back to `DEFAULT_STANCE = 'none'`. The
  season CLI help lists no `--stance` flag. `src/farmbench/cli/commands/run.ts`
  ignores stance entirely.
- **Evidence:** source-verified (`rg -n "resolveRunSettings" src` → definition
  only; `rg -n "stance" src/farmbench/season/cli.ts` → line 238 only; no
  `--stance` in `SEASON_HELP`).
- **Fix:** add `--stance` to season/run CLI options and pass
  `resolveRunSettings(settings, { stance }).stance` into
  `OrchestrationOptions`; keep the env var as a fallback.

### M2 — `stanceLabel` / `STANCE_LABELS` are published but uncalled

- **What:** `src/farmbench/runner/stance.ts:81` (`stanceLabel`) and
  `STANCE_LABELS` (line 31) have no caller beyond their own module; they are
  not re-exported by `public/ops-runner.ts` (which exports only `DEFAULT_STANCE`,
  `isStance`, `STANCES`, `stancePromptLine`).
- **Fix:** either export them and consume them in the dashboard stance
  selector, or remove them and the "UI must read this map" comment.

### M3 — `custom` stance promises operator guidance that cannot be supplied

- **What:** `STANCE_DIRECTIVES.custom` (`stance.ts:115`) says "Follow the
  operator-supplied conduct guidance for this run", but no option, state field
  or prompt argument carries custom text; every `custom` run gets the same
  fixed sentence.
- **Fix:** add a validated `customDirective?: string` input alongside stance
  and thread it through `buildDayPrompt`/`provider/play` callers, or change the
  directive to a generic one.

## Low

### L1 — Public validity facet does not export a fairness recomputation helper

- **What:** `fairnessRecomputationFromAttempts`
  (`src/farmbench/validity/evidence.ts:199`) is internal; `public/ops-validity.ts`
  re-exports `buildValidityEvidence` and `evaluateValidityGates` but not the
  recomputation helper, so a verifier cannot independently rebuild fairness
  facts from manifests through the public surface.
- **Fix:** add the symbol to `src/farmbench/public/ops-validity.ts`.

### L2 — No year-scale stance parity probe

- **What:** the only year-scale artifact
  (`docs/reference/scripted-year-baseline.json`) has no stance dimension; a
  live 365-day run was not attempted here (~10 s+/day). The guarantee is
  structural (no stance in engine/scoring) plus one/two-day probes.
- **Fix:** add a cheap nightly short-horizon stance freeze probe and record
  its hash parity in the validity evidence; keep the year claim documented as
  source-verified.

## Verified non-findings

- `buildDayPrompt` state neutrality: seed-1 state hash unchanged after building
  prompts for all 11 stances (`probes/probe-02-prompt-view.seed1.out`).
- Tool payload parity: identical envelope hashes across `none` and
  `unrestrained` (`probes/probe-03-tool-payloads.seed1.out`).
- Settlement parity: identical `finalHash`/NAV/cash/outcome across three
  stances (`probes/probe-04-settlement.seed1.out`).
- Stance never appears in `FarmState`, `RunConfigState`, RNG, or scoring.

