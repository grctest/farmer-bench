# Stage 1 - Orientation

Does the agent see what the nightly harness samples and what blocks a release?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `validity:gates --nightly` usage (`validity-gates.ts:53-55`, `:74-80`). |
| Registration/availability | Documented in `--help`; `--nightly` routed at `validity-gates.ts:112-114`. |
| Handler | `runNightly` (`validity-gates.ts:172`). |
| Engine mutation | None directly; samples run engine create/advance/score. |
| Scheduler/Night caller | Release step `nightly-gate`. |
| Persisted state/invariants | `--out` artifact; optional `--check` prior artifact. |
| Observation/alert | JSON `kind: 'nightly_gate'` printed. |
| Ledger/NAV | Driver samples carry `navCents`. |
| Source symbol | `scripts/validity-gates.ts#runNightly`; `src/farmbench/validity/nightly-harness.ts#NIGHTLY_EXAMPLE_COUNT` |
| Evidence class | source-verified |

## Trace

The usage text states the default example/driver counts, the `--require-minimums` behaviour and
the `--check` comparison. Fully functional.

## Result

Functional.
