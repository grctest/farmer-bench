# Stage 3: Certification and training

Whether `train_worker` and `manage_workforce action=certify` grant distinct, priced credentials, and whether named safety certificates gate dangerous work.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `train_worker` (`tools/registry/labor-training.ts`), `manage_workforce action=certify` (`tools/registry/workforce.ts:262-283`). |
| Reachable | Verified | Certification requires a known worker, a published exam id, no existing cert, attempts < 12, cooldown elapsed and cash (`engine/workforce.ts:977-1017`). |
| Executed | Verified (symbol) | `attemptCertification` charges the fee, rolls a seeded pass and raises skill on success (`:1018-1113`). |
| Effective | Partial | A pass grants a real certification and +0.1 skill; a fail charges the fee with no credential (`:1060-1081`). But the scheduler only enforces certs for spray/haul, so an `equipment_training` cert is not required to run most machinery (CW-03), and certification does not check employment (CW-05). |
| Observable | Verified | Returns `passProbability`, `attempts`, cooldown dates; failures carry cost and next attempt day. |
| Settled | Verified | `professional_fees` debit / `cash` credit; seam updated with attempts and cooldown. |
| Repeatable | Verified | Cooldown and attempt cap bound retries (`CERT_RETRY_COOLDOWN_DAYS`, `MAX_CERT_ATTEMPTS`). |

## Trace

- Public tool/action: `train_worker`, `manage_workforce action=certify`.
- Registration/availability: labor domain, `M/A/E`.
- Handler: labor-training and workforce certify branches.
- Engine mutation: `worker.skill`, `certifications`, `training`, `workerSeams.certAttempts/nextAttemptDay`.
- Scheduler/Night caller: `operatorQualifiedForOperation` reads certifications.
- Persisted state/invariants: worker and seam records.
- Observation/alert: status `certAttempts`.
- Ledger/NAV: exam fee to `professional_fees`.
- Source symbol: `src/farmbench/engine/workforce.ts#attemptCertification`.
- Evidence class: source-verified.

## Verdict

Partially functional. The two paths are distinct (training never grants a caller-named credential, `labour-management.ts:526-529`) and exams are priced and seeded; certificate enforcement is incomplete.
