# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Re-checked at execution | `operatorQualifiedForOperation` runs at dispatch (`scheduler/index.ts:275-390`) | source-verified |
| Fatigue gate | `workerAvailable` + daily cap (`src/farmbench/engine/labor.ts:491-502`, `:562-581`) | source-verified |
| Queue with recovery | refused orders stay queued or paused | source-verified |

## Trace

- Tool: `activate_work_order`, `spray_field`
- Handler: scheduler
- Night: `runNightDomainPasses`
- Symbols: `operatorQualifiedForOperation`
- Class: source-verified

## Assessment

Pass.
