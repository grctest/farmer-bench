# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill prices work | `workerSkillFactor` (`workforce.ts:1190-1208`) | source-verified |
| No separate band | four bands only in `labour.json` | source-verified |
| Cert path exists | `attemptCertification`, `CERT_EXAM_IDS` (`workforce.ts`) | source-verified |

## Trace

- Tool: `train_worker`, `manage_workforce certify`
- Ledger: training/exam fees, role-band wages
- Symbols: `attemptCertification`
- Class: source-verified

## Assessment

Pass.
