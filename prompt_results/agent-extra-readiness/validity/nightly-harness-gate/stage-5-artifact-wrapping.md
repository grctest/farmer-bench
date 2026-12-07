# Stage 5 - Artifact wrapping

Is `buildNightlyArtifact` called anywhere to produce a reviewable content-hashed artifact?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `buildNightlyArtifact(masterSeed, report)` (`nightly-harness.ts:422`). |
| Registration/availability | Called by `runNightly` (`validity-gates.ts:202`). |
| Handler | Returns `{ schemaVersion: 1, masterSeed, reportHash, report }`. |
| Engine mutation | None. |
| Scheduler/Night caller | Release nightly step writes `dist/nightly-report.json` via `--out`. |
| Persisted state/invariants | `reportHash = canonicalHash(report)` (`:429`). |
| Observation/alert | Embedded in the printed JSON and in `dist/release.json` (`release.ts:507-514`). |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact` |
| Evidence class | source-verified |

## Trace

Not dead code: `runNightly` calls it and writes the full artifact to the `--out` path. The
release step's `--out dist/nightly-report.json` is subsequently read and summarized into
`dist/release.json`. Fully functional.

## Result

Functional.
