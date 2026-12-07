# Stage 4 - Gate evaluation

Trace evaluation over all V1-V9 ids and confirm every id is exercised, not a subset.

## What the loop expects

`evaluateValidityGates` returns a result for V1-V9 and V13 always, plus V10-V12 when their sections/verifiers are present.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `evaluateValidityGates` exported (`src/farmbench/validity/gates.ts:439`). |
| Reachable | Pass | Called by `validityReleaseReport` (`gates.ts:563`) and evidence helpers (`src/farmbench/validity/evidence.ts:379`, `390`). |
| Executed | Pass | The returned array literally contains V1-V9 and V13 (`gates.ts:469-533`), then spreads V10/V11/V12 conditionally (`gates.ts:534-551`). |
| Effective | Pass | Each gate's `pass` feeds `publishable = results.every(pass)` (`gates.ts:559-568`). |
| Observable/recoverable | Pass | Per-gate `evidence` strings explain failures (`gates.ts:737-742`, `813-821`, etc.). |
| Settled/durable | Pass | Pure function. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `evaluateValidityGates(evidence, verifiers)`.
- Registration/availability: exported from the validity barrel via `gates.ts`.
- Handler: `validityReleaseReport`.
- Engine mutation: none.
- Scheduler/Night caller: V11 consumes nightly evidence when supplied (`gates.ts:583-609`).
- Persisted state/invariants: none.
- Observation/alert: gate `evidence` text.
- Ledger/NAV: V5 checks finite NAV and a clock-derived 1,460-tick horizon (`gates.ts:16-18`, `841-854`).

## Verdict

Fully functional. All mandatory ids are iterated. V10-V12 are conditional by design (`lat.md/design-decisions.md:63`), which is a fairness/coverage gap discussed in stage 5 and F-01-04, not an iteration bug.
