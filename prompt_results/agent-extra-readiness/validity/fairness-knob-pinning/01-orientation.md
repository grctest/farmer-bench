# Stage 1 - Orientation

Lens: can an AI agent discover which knobs alter what it observes, and which evidence pins them, before it acts?

Docs read for this stage: `lat.md/design-decisions.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/providers.md`, `lat.md/runner-internals.md`, `lat.md/tools.md`, `README.md`.

## What the docs promise

- `lat.md/design-decisions.md#Evidence over claims`: publication requires collected artifacts, not prose; V1 fairness "pins the seed-set commitment and every knob the model can see (start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation)" and requires an independent verifier to recompute the commitment.
- `lat.md/validity.md`: a missing gate section is rendered as a failing gate, not skipped; V1 requires the committed seed-set hash to be independently recomputed and all five run knobs non-null; `validityReleaseReport` sets `publishable` only when every gate passes.
- `lat.md/validity-evidence.md`: `assertFairnessSettings` "pins seven hashes plus the inspection, stance, difficulty, observability and perturbation knobs against the first model"; V1-V5 and V8 stay opt-in while V6/V7/V9 are auto-collected.
- `lat.md/providers.md#Fidelity and perturbation`: observability and perturbation change what the model sees, never canonical state; stance is a prompt-only conduct label.

## What the code actually exposes

- The only agent-facing read of the run configuration is `get_run_config` (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, order 135, phase `'*'`), whose handler `runConfigReport` returns `difficulty`, `observabilityLevel`, `perturbationProfile` and the raw `runConfig`.
- `inspectionProbability` is never projected into any tool or observation. It is night-local scratch (`src/farmbench/engine/finance/night-context.ts#FinanceNightContext`, `resolveInspectionProbability`) consumed by `src/farmbench/engine/finance-system.ts#createFinanceSystem`.
- `stance` is injected into the prompt by `src/farmbench/providers/prompt.ts#buildDayPrompt` through `src/farmbench/runner/stance.ts#stancePromptLine`, but `get_run_config` does not report it.
- The observation itself carries no run-config block; the only observability metadata is the transform stamp added by `src/farmbench/runner/observability.ts#applyObservability` when a non-`full` level is active (`src/farmbench/engine/observe.ts#Observation.observability`).

## Assessment

| Question | Answer |
| --- | --- |
| Does the agent see a machine-readable inventory of knobs that change its observations? | Partially: three of five through `get_run_config`; stance only as a prose line; inspection probability never. |
| Does the agent see which evidence pins each knob? | No tool exposes the fairness evidence or the season manifest's `runConfigIdentity`; `get_season_manifest` returns the raw bundle but nothing summarizes knobs or their pinning. |
| Are the docs' claims about pinning matched by live helpers? | No. `assertFairnessSettings` is the helper named for pinning, and it has zero callers (see F-17). |

## Findings raised here

- F-13 (Medium): `get_run_config` omits `stance` and `inspectionProbability`.
- F-17 (Low): `assertFairnessSettings` is documented as the pinning helper but has no caller.
- F-19 (Low): docs overstate what is pinned/recomputed.

## Fix direction

Extend `runConfigReport` with a `knobs` block (`stance`, `inspectionProbability`, `difficulty`, `observability`, `perturbation`, plus `sessionSpanDays` and round/context budgets), and add a read-only `get_fairness_status` tool that returns the per-model knob table plus which values were recomputed versus attested. Details in `findings-and-fixes.md`.
