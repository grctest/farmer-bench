# Stage 2 - Certification (hire, train, certify)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `hire_worker`, `train_worker` in `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`; `manage_workforce action=certify` in `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`. |
| Reachable | pass | Requires cash and an employed worker; unknown cert ids are refused against the engine allowlist. |
| Executed | pass | `src/farmbench/engine/workforce.ts#attemptCertification` runs a seeded exam and records the credential; `train_worker` pays for skill gain through `src/farmbench/engine/labour-management.ts#trainWorker`. |
| Effective | pass | Credentials are consumed by `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` and task gates (`cdlGateForHaul`, spray credentials); a duplicate credential is rejected rather than double-charged. |
| Observable / recoverable | pass | Rejection names the missing prerequisite; `get_hire_market`/`get_worker_performance` list candidates and certs. |
| Settled / durable | pass | Wages/exam fees post to the ledger; certs persist on the worker record validated by labour invariants. |
| Repeatable / economical | pass (technical) | Multiple workers/certs per season; profitability is stage 7. |

## Trace

- Tools: `hire_worker`, `train_worker`, `manage_workforce {action:'certify'}`.
- Registration: `laborTrainingToolEntries`, `workforceToolEntries`.
- Handler: certification action -> `attemptCertification`; training -> `trainWorker`.
- Engine mutation: worker record (skill, certifications), cash posting.
- Night caller: payroll/review passes read the records.
- Persisted state: `state.labour.workers`.
- Observation/alert: `get_safety_status` worker certification list.
- Ledger/NAV: cash debit for exam/training.
- Exact symbols: `attemptCertification`, `trainWorker`, `SAFETY_CERTIFICATIONS`, `operatorQualifiedForOperation`.

## Notes

`attemptCertification` outcome is seeded, so a failed exam is a specific, recoverable rejection. No defect found.
