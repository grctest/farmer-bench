# Stage: null knobs

Design intent: `lat.md/validity.md#Publication gates` V1 requires the fairness knobs to be pinned. The prompt asks that all-null fairness knobs must not satisfy V1.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | V1 result in the release report. |
| Reachable | Yes | any fairness evidence. |
| Executed | Yes | `knobsSet` per model (`src/farmbench/validity/gates.ts:688-699`). |
| Effective | Yes | each of inspection, stance, difficulty, observability, perturbation must be non-null and defined. |
| Observable/recoverable | Yes | V1 evidence string reports `runKnobsPinned`. |
| Settled/durable | Yes | V1 fails closed on missing values. |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Knob check:** `knobsPresent = models.length > 0 && models.every(knobsSet)` (`gates.ts:699`).
- **Mismatch check:** models must share the same knob values (`:670-680`).
- **Other V1 inputs:** committed seed set hash + verifier, rules/scoring hash bindings, stance separability (`:681-736`).
- **Stance exception:** absent `stanceSeparability` is treated as separable (`:722-727`), unlike the null knobs (F48-2).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/validity/gates.ts#evaluateFairness` (called from `#evaluateValidityGates`).
- **Evidence class:** source-verified.

## Notes

All-null fairness knobs fail V1 as required. The one V1 input that can pass by absence is stance separability.
