# Stage 7 — Fairness bundle

Does the stance label and separability verdict land in published fairness evidence?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| V1 requires stance knob non-null and equal across models | `src/farmbench/validity/gates.ts:675-699` | source-verified |
| V1 can consume a separability report | `src/farmbench/validity/gates.ts:244`, `:477`, `:662`, `:722-727`, `:736` | source-verified |
| Separability report is optional evidence input | `src/farmbench/validity/evidence.ts:95`, `:151-153`, `:277` | source-verified |
| No production caller supplies it | grep `stanceSeparability` finds only `evidence.ts` and `gates.ts` | source-verified |
| `PERSONA_FALSIFICATION_REPORT` only re-exported | `src/farmbench/runner/conduct.ts:562-605`; `src/farmbench/public/ops-runner.ts:14` | source-verified |

## Trace

- Tool/schema: validity evidence assembly.
- Registration/availability: `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:109-160`), `evaluateValidityGates` (`src/farmbench/validity/gates.ts:469-481`).
- Handler: V1 fairness evaluation.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: fairness evidence is per-model provenance.
- Observation/alert: evidence string reports `stanceSeparable=not supplied` when absent (`gates.ts:725-727`, `:740`).
- Ledger/NAV: not part of `allowed` economics beyond gate pass.
- Source symbol: `src/farmbench/validity/gates.ts#evaluateFairness`.
- Evidence class: source-verified.

## Result

Partially functional. The stance label reaches the bundle as a fairness knob. The separability verdict does not land in production because no caller supplies `stanceSeparability`; when absent the gate treats it as pass (`gates.ts:722-723`). See F-11-02, F-11-04.
