# Stage 3 - Certification and training

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `train_worker` (`laborTrainingToolEntries`) and `manage_workforce action=certify` (`workforceToolEntries`). |
| Reachable | pass | Requires cash and an employed worker; duplicate credentials are refused. |
| Executed | pass | `src/farmbench/engine/labour-management.ts#trainWorker` pays for skill gain; `src/farmbench/engine/workforce.ts#attemptCertification` runs a seeded exam and records the certificate. |
| Effective | pass | Spray operations require both `SPRAY_REQUIRED_CERTIFICATION` and `WPS_REQUIRED_CERTIFICATION` in `operatorQualifiedForOperation`; a haul gate uses CDL. |
| Observable / recoverable | pass | A failed exam is a specific rejection and can be retried; skill-floor rejections name training. |
| Settled / durable | pass | Fees and wages post once; certs persist. |
| Repeatable / economical | pass | Multiple workers/certifications per season. |

## Trace

- Tools: `train_worker`, `manage_workforce {action:'certify'}`.
- Engine: `trainWorker`, `attemptCertification`, `SAFETY_CERTIFICATIONS`.
- Scheduler consumer: `operatorQualifiedForOperation`.
- Persisted state: worker skill and certifications.
- Observation/alert: gaps and safety status.
- Ledger/NAV: cash debit.
- Exact symbols as above.

## Notes

Both paths are distinct: training raises skill, certification grants a named credential. No defect found.
