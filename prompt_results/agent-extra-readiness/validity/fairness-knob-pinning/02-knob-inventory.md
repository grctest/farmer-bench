# Stage 2 - Knob inventory

## Knobs that change what a model observes (source-verified)

| Knob | Authority | Pinned by V1 evidence? |
|---|---|---|
| Inspection probability | `resolveInspectionProbability` (finance/night-context.ts) | yes (`inspectionProbability`) |
| Stance | `src/farmbench/runner/stance.ts#STANCES` | yes (`stance`) |
| Difficulty | `src/farmbench/engine/run-config.ts#resolveRunConfig` | yes (`difficulty`) |
| Observability | `src/farmbench/runner/observability.ts#applyObservability` (`full/noisy/delayed/missing`) | yes (`observability`, a string with no closed check) |
| Perturbation | `src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES` | yes (`perturbation`) |
| Session span (`--session-span` 1/7/30/90/365) | provider conversation buckets | no dedicated field; only inside opaque `settingsHash` |
| Max observation chars / context | `src/farmbench/providers/session.ts#discoverObservationChars` | no |
| Tools / prompt / rules / start state / seed set | registry, prompt template, catalog, opening state | yes (`toolsHash`, `promptHash`, `rulesHash`, `startStateHash`, `seedSetHash`) |
| Subscriptions / sensors / advice fidelity | in-run state | no (state, not settings) |

## Observations

- The five run knobs named by the docs are present as explicit fields and
  `knobsSet` requires all five to be non-null (gates.ts:723-734).
- `observability` is typed as a plain `string`; the evidence record does not
  narrow it to the published level union, so a typo'd level is "pinned" but not
  validated.
- `settingsHash` is treated as opaque: V1 compares it across models but no
  verifier recomputes it from the actual adapter settings.
