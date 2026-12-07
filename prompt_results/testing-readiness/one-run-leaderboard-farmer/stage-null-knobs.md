# Stage: null fairness knobs (V1)

Whether all-null fairness knobs fail V1.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Fairness evaluation | model evidence | always-on | `evaluateFairness` | none | none | none | pass/fail | none | `src/farmbench/validity/gates.ts:654-743` | source-verified |
| Knob presence | n/a | n/a | `knobsSet` | none | none | none | all six non-null | none | `gates.ts:688-699` | source-verified |
| Commitment verify | seed manifest | verifier | `recomputeCommittedSeedSetHash` | none | none | none | equality check | none | `gates.ts:681-687` | source-verified |

## Trace

- `knobsSet` requires `inspectionProbability`, `stance`, `difficulty`,
  `observability` and `perturbation` to be neither `null` nor `undefined`
  (`gates.ts:688-699`); `knobsPresent = models.length > 0 && every(knobsSet)`.
- `pass` requires `knobsPresent` plus a non-empty committed seed-set hash, no
  cross-model mismatches, `commitmentVerified`, `rulesBound`, `scoringBound`
  and `stanceSeparable` (`gates.ts:728-736`).
- With all-null knobs, `knobsPresent` is false, so V1 fails regardless of any
  other evidence.
- With no verifiers supplied, `commitmentVerified`, `rulesBound` and
  `scoringBound` are all false, so V1 also fails closed on missing verifiers.

## Conclusion

Fully functional. Null knobs cannot satisfy V1.
