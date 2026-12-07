# Stage 6 - Gate call check

Does the report or release path actually call the validity release report, or bypass it?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `validityReleaseReport` (`gates.ts:559`). |
| Registration/availability | Called by `evaluatePublicationGate` (`publish-gate.ts:66`), `validity-gates.ts` (`:144`, `:379`, `:665`) and `production-verifiers` consumers. |
| Handler | Evaluates V1-V13 and requires every gate to pass (`gates.ts:563-567`). |
| Engine mutation | None. |
| Scheduler/Night caller | Release validity step + publish CLI. |
| Persisted state/invariants | `dist/validity-evidence-collection.json.publishable`. |
| Observation/alert | Non-zero exit on failure. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/validity/gates.ts#validityReleaseReport` |
| Evidence class | source-verified |

## Trace

The release path does call `validityReleaseReport` - both in the collection script and in the
publish command - so the prompt's "reports never call validityReleaseReport" premise holds
only for the **season report** writer, not for the release workflow. Within the season report
path there is no call at all: `buildSeasonReport` accepts a precomputed report and the CLI
does not compute one. Additionally, `writeSeasonReport` lets a caller-supplied `release`
override the report's own stored `validity` (`reports.ts:321`), so a passing override can mask
a failing stored report.

## Result

Partially functional. Findings RPS-01 (High), RPS-02 (Medium).
