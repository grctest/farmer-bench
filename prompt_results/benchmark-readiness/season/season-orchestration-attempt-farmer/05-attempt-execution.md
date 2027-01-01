# 5. Attempt execution

## Contract
`executeAttempt` runs the provider day, records `AttemptRunConfigIdentity`, and returns the attempt, manifest and optional archive (`lat.md/scoring.md#Season orchestration`, `src/farmbench/season/attempt.ts`).

## Evidence
- Code: `src/farmbench/season/attempt.ts#executeAttempt` wraps the run in an attempt-scoped warning sink and returns `{ attempt, manifest, archivePath }`.
- Code: `#attemptRunConfigIdentity` builds `{ horizonDays, difficulty, observability, perturbation, rulesHash, catalogHash, scoringHash }` and is persisted on every manifest via `orchestration.ts`.
- Probe: manifests carried `runConfigIdentity` and `contentHash: ["84ad7fdfb7be","005d3903f35e"]`.

## What works
- Attempts execute exactly once; resume skips them (probe `resume.invocations: 0`).
- A harness exception becomes an `AttemptHarnessFailure` and produces a `harness_error` manifest that still occupies its slot.

## Gaps
- None observed on the exercised path. Note that provider failure outcomes are preserved without retry by design.

## Fix
- None.

