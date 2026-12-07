# Stage 4 — Separability evidence

Does `buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Measured feature spreads | `CONDUCT_FEATURES` + `featureSpread` at `src/farmbench/runner/conduct.ts:450-516` | source-verified |
| Distinct signature grouping | `src/farmbench/runner/conduct.ts:517-529` | source-verified |
| Verdict field | `separable: separabilityPct >= SEPARABILITY_THRESHOLD_PCT` at `:535` | source-verified |
| Threshold constant | `SEPARABILITY_THRESHOLD_PCT = 50` at `:448` | source-verified |
| Production consumers | only re-exported by `src/farmbench/public/ops-runner.ts:10-17`; no other caller | source-verified |

## Trace

- Tool/schema: none; pure report over `ConductSample[]`.
- Registration/availability: `ops-runner` export.
- Handler: `buildStanceSeparabilityReport`.
- Engine mutation: none (reads conduct profiles).
- Scheduler/Night caller: none.
- Persisted state/invariants: not persisted by itself.
- Observation/alert: none.
- Ledger/NAV: none; conduct is explicitly non-scoring (`conduct.ts:1-4`).
- Source symbol: `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport`.
- Evidence class: source-verified.

## Result

Partially functional. The verdict is genuinely computed, not prose, but no production path consumes it, and the samples it receives come from persona runs that are not stance-driven (stage 3). See F-11-02.
