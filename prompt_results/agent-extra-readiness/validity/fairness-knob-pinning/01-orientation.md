# 01 — Orientation

## Question

Does the agent see which knobs alter what a model observes and which evidence pins them?

## Design contract read

- `lat.md/design-decisions.md#Evidence over claims` — "Every V1–V9 evidence section is optional and a missing one fails closed with `pass: false` … V1 fairness pins the seed-set commitment and every knob the model can see (start state, prompt, rules, tools, settings, inspection, stance, difficulty, observability, perturbation)".
- `lat.md/validity.md#Publication gates` — V1 is always evaluated; `validityReleaseReport` publishes only when every returned gate passes and the strict V1–V13 profile is present.
- `src/farmbench/validity/gates.ts#FairnessModelEvidence` (line 60) is the record: `modelKey`, `seedSetHash`, `startStateHash`, `promptHash`, `rulesHash`, `toolsHash`, `settingsHash`, `inspectionProbability`, `stance`, `difficulty`, `observability`, `perturbation`.

## Agent-facing surface checked

- `src/farmbench/tools/registry/observe.ts#get_validity_status` (line 385) is the only validity tool in the provider-visible registry (`providerVisibleTools()`, `src/farmbench/tools/registry.ts#providerVisibleTools`).
- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) is the single observation projection consumed by `get_observation`, prompts and scoring.

## Observed result (seed 1)

`probes/probe-orientation-inventory.seed1.ts` → `probes/probe-orientation-inventory.seed1.out`:

- `availableTools(session)`: 520 tools, `get_validity_status` present, `get_observation` present.
- `get_validity_status` payload keys: `gateIds`, `strictGateIds`, `schemaRollout`, `authority`, `catalogProvenance`, `publicationCommand`.
- Knob-name scan of the payload: `mentionsObservability=false`, `mentionsDifficulty=false`, `mentionsPerturbation=false`, `mentionsStance=false`, `mentionsInspection=false`, `mentionsSeeds=true` (only because `"seed"` appears in no knob context).
- `get_observation` top-level keys (59 keys) contain **no** `runConfig`, and `fairnessFields=[]`.

## What works

- The gate set and the strict profile are visible to the agent, and the publication command is named.
- The observation tool returns the state, markets, weather and catalogues the agent needs to act.

## What is broken or missing

- The agent is never told which knobs change what it sees. `get_validity_status` lists gate ids but no observation-affecting knob (`observability`, `difficulty`, `perturbation`, `stance`, `inspectionProbability`) and no evidence mapping.
- `get_observation` omits the run's own `runConfig` (probe: `hasRunConfig=false`), so the agent cannot see whether it is under a noisy/delayed projection or a reordered tool schema.
- `src/farmbench/tools/input-schema-fallbacks.json` has no entry for `get_validity_status` or `get_observation` (both are zero-argument read tools), so the enabling-tool/schema surface offers the agent no fairness-specific enabling tool at all.
- There is no fairness-evidence tool at all; `get_validity_status` does not report V1 status or where V1 evidence comes from.
- `farmbench validity`/`publish` are CLI-only (`src/farmbench/cli.ts` lines 276-330); the model cannot publish or check its own fairness record.

## Fixes

- Add a `knobs`/`fairness` block to `get_validity_status`: `{ knobs: [{ id:'observability', value:'full', evidence:'V1.observability' }, ...], v1: 'not supplied' }`.
- Project `runConfig` (`difficulty`, `observability`, `perturbationProfile`, `rulesetId`) into `get_observation`, or at least its observation projection identity.
- Add a short `lat.md` paragraph to `tool-catalog#Observation and memory` naming the knob→evidence mapping so the docs and the tool agree.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: orientation exposes gates, not knobs — finding F5

