# Stage 7 — Fairness bundle

## Question

Does the stance label and separability verdict land in published fairness evidence through `public/ops-runner.ts`, so a verifier can read them?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` (line 29) ties stance to "fairness evidence explicit in [[validity#Publication gates]]"; `lat.md/design-decisions.md#Evidence over claims` (lines 37-41) requires collected artifacts; `lat.md/validity-evidence.md#Capabilities and disclosure` (line 17) says `assertFairnessSettings` enforces fairness reporting; `lat.md/validity.md#Publication gates` (lines 7-11) describes V1 fairness and `ValidityEvidence`.

## What works

- `FairnessModelEvidence` does declare a `stance: string | null` field (`src/farmbench/validity/gates.ts:41-54`), and V1's `evaluateFairness` compares it across models (`:266`), so two models with different stances cannot silently join one rankable season. Probe P5: same stance → V1 `pass:true`; divergent stance → `pass:false` (`mismatches=m1`); `null` vs `'pragmatist'` → `pass:false`. This is a real, measured pin.
- `public/ops-runner.ts` re-exports `Stance`, `stancePromptLine`, `STANCES`, `buildStanceSeparabilityReport`, `SEPARABILITY_THRESHOLD_PCT`, `runPersona`, and `PERSONAS` (`:9-14`, `:110-116`, `:209-215`). An external consumer *can* assemble a stance report by hand.

## What is broken or missing for an AI agent

- **No verifier-readable label or verdict is produced.** Probe P8: `collectAutomatedValidityEvidence()` returns only `v6/v7/v9`; the assembled bundle contains no stance token and no separability field. `buildValidityEvidence({})` returns `{}`. The `stance` field in `FairnessModelEvidence` is only populated when a caller supplies it — no production code in `src/` or `scripts/` does.
- **The documented stance-equality enforcer is dead.** `assertFairnessSettings` (`validity/disclosure.ts:122-150`) has zero callers in `src/`, `scripts/`, or `tests/`; it is listed in `scripts/unused-exports-baseline.json:233` as an accepted dead export and is not re-exported by `public/ops-validity.ts:3-46`. The `lat.md/validity-evidence.md:17` claim is false on every live path.
- **V1 consumes stance only as an equality knob.** `evaluateFairness` (`gates.ts:249-290`) never reads a separability verdict and publishes only a pass/fail string; even a `separable:false` report cannot change V1. `assertFairnessSettings` mirrors the same knobs but, being dead, adds no enforcement.
- The fairness gate's evidence text (`:287`) mentions "stance" in a sentence, but that sentence is not a record of the label's value; a verifier comparing bundles cannot tell which stance was used.

## Fix

1. Extend `ValidityEvidence` with a `stance` section carrying `{stance, separabilityPct, separable, threshold, featureSpread, duplicateGroups, seed, personaIds}` from `buildStanceSeparabilityReport`, and populate it in `collectAutomatedValidityEvidence` from an ops-runner persona sweep.
2. Wire `assertFairnessSettings` into the V1 evidence assembly (or delete it and amend `lat.md/validity-evidence.md#Capabilities and disclosure`), and export `FairnessSettingsInput` through `public/ops-validity.ts`.
3. Add a verifier test that reads a published bundle and asserts both the stance label and the `separable` verdict are present; fail closed when absent.

## Evidence citations

`src/farmbench/validity/gates.ts#FairnessModelEvidence:41-54`, `#evaluateFairness:249-290`, `#evaluateValidityGates:182-235`; `src/farmbench/validity/disclosure.ts#assertFairnessSettings:122-150`; `src/farmbench/public/ops-validity.ts:1-46`; `src/farmbench/public/ops-runner.ts:3-14,110-116,209-215`; `scripts/unused-exports-baseline.json:233`; probes P5 and P8.
