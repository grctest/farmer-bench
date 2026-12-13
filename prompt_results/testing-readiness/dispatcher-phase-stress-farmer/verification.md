# Verification: dispatcher / phase-budget stress

## Fixed setup

Seed 1, single shipped ruleset, 365-day attempt, default observability `full`
unless a finding names another level.

**Runtime: not re-probed.** No test suite, check chain, dispatcher probe, model
provider or `lat check` was run.

## Verified in source

| Claim | Evidence |
| --- | --- |
| Phase budgets 5/4/4/0 + 3 reflection | `engine/clock.ts:20-58` |
| Round-budget guard | `runner/dispatcher.ts:1008-1030` |
| Budget auto-close commits | `dispatcher.ts:756-815`; `phase-advance.ts:166-174` |
| Night mutation gate | `dispatcher.ts:1164-1184` |
| Terminated-run reads allowed | `runner/invoke-guards.ts:18-20` |
| Idempotency key content-addressed | `dispatcher.ts:900-919` |
| 3-strike lock and recovery fields | `dispatcher.ts:150-159, 1063-1069, 1250-1266, 1612-1620` |
| Batch caps, ordering, rollback | `dispatcher.ts:1675-1816`; `runner/session-snapshot.ts:67-160` |
| Batch keeps strikes monotonic | `session-snapshot.ts:122-134` |
| Sleep parse and clamp | `runner/phase-controller.ts:20-70`; `dispatcher.ts:838-850`; `phase-advance.ts:294-382` |
| End-day transition bound | `dispatcher.ts:1416`; `phase-advance.ts:335` |
| Result-code mapping | `tools/registry-types.ts:435-453`; `tools/tool-codes.ts:944-958` |
| Unknown handler code -> harness fault | `dispatcher.ts:1495-1508` |
| Telemetry/observation locks | `dispatcher.ts:589-641`; `tools/tool-codes.ts:122-143` |
| Observability config unconsumed | `run-config.ts:298-302`; `runner/observability.ts:185-275, 342-505` |
| Replay resume compares hashes | `cli/commands/replay.ts:189-287` |

## Not verified

- No live saturated-phase run, so no measured lock timing or batch rollback
  against a real store.
- No assertions about how often `ROUND_BUDGET_EXHAUSTED` is actually reachable
  through the public `invokeTool` path (the auto-close usually pre-empts it).
- No replay round-trip executed.
- No observability level was exercised end to end; findings are static.

## Queries used

- `grep` over `lat.md` for `round|budget|strike|idempot|batch|sleep|observability|replay|lockedUntilPhase`.
- `grep` over `src/farmbench` for `invokeToolCore|invokeBatch|idempotencyKey|failureKey|lockedUntilPhase|parseSleepRequest|MAX_END_DAY_TRANSITIONS|toolStatusForCode|classifyToolError|missingRecordPct|noisePct|delayHours|ambiguousAlertPct|horizonEndAbsoluteDay|snapshotSessionMutable|restoreSessionMutable`.
- Targeted reads: `runner/dispatcher.ts` (guard and batch regions),
  `runner/phase-controller.ts`, `runner/phase-advance.ts`, `runner/limits.ts`,
  `runner/invoke-guards.ts`, `runner/tool-validation.ts`, `runner/observability.ts`,
  `runner/session-snapshot.ts`, `tools/registry-types.ts`, `tools/tool-codes.ts`,
  `tools/dry-run.ts`, `engine/run-config.ts`, `engine/facade.ts`,
  `cli/commands/replay.ts`.

## Evidence summary

Guard order, budgets, locks, rollback and commit paths are coherent. The defects
are mostly at the edges: persisted observability settings that do nothing, an
evadable strike key, incomplete batch result arrays, and small contract
mismatches.
