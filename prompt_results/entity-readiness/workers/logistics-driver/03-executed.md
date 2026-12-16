# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Haul binds through scheduler | `operatorQualifiedForOperation` (`scheduler/index.ts:275-390`) | source-verified |
| Weight gate runs before a slot | `haulLoadGate` (`crop-haul.ts:384-450`) | source-verified |
| Night pass runs | `runNightDomainPasses` (`labor-system.ts:1174`) | source-verified |

## Trace

- Tool: haul work order
- Handler: scheduler dispatch
- Night: `createSchedulerSystem`
- Symbols: `runScheduler`, `haulLoadGate`
- Class: source-verified

## Assessment

Pass.
