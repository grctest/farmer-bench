# Stage 04 — Value bounds

## Promise

`assertScenarioLibrary` bounds difficulty to `standard|hard|stress`, observability to `full|noisy|delayed|missing`, perturbation to the five profiles, `inspectionProbability` to `[0,1]`, stance to valid stances and `pairedWith` to an existing scenario id.

## Observed

Probe (`bun /tmp/fbprobes/scenarios.ts`):

```
badDiff rejected: unknown difficulty tier in x
badObs rejected: unknown observability level in x
badMissingObs ACCEPTED
badPert rejected: unknown perturbation profile in x
badInspect rejected: scenario x inspectionProbability must be in [0, 1]
badStance rejected: scenario x references unknown stance nope
badPair rejected: scenario x references unknown pair nope
zeroDays rejected: scenario x days must be positive
floatDays rejected: scenario x days must be positive
```

`observability: 'missing'` is accepted as intended (the four engine-state levels match `src/farmbench/runner/observability.ts#OBSERVABILITY_LEVELS`). `pairedWith` is validated against the full scenario list, not just previously seen ids.

## Verdict

**Works.** All documented bounds are enforced and `missing` is correctly admitted.

## Fix

None.
