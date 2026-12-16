# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill prices milking | `workerSkillFactor` (`workforce.ts:1190-1208`) | source-verified |
| No milker wage band | labour catalog has only machinery/field/livestock/logistics bands (`src/farmbench/catalog/data/labour/labour.json`) | source-verified |
| Training distinct from specialty | `train_worker` vs `manage_workforce specialty` are separate handlers | source-verified |

## Trace

- Tool: `train_worker`, `manage_workforce`
- Handler: `trainWorker`, `setWorkerSpecialty`
- Ledger: training fee, role-band wages
- Symbols: `trainWorker`, `attemptCertification`
- Class: source-verified

## Assessment

Pass.
