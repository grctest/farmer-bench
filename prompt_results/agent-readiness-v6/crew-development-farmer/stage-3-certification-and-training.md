# Stage 3: Certification and training

## Verdict

**Partially functional.** train_worker pays for a skill gain while attemptCertification uses seeded exam outcomes and named safety certificates; the two are not interchangeable and dangerous-work gates use certificates.

## Public surface and trace

- **Public tool / action:** train_worker (M/A/E); manage_workforce action=certify (M/A/E)
- **Exact schema / aliases:** workerId, course/certificate id; exam seeded from state/catalog.
- **Registration & availability predicate:** laborTrainingToolEntries (registry/labor-training.ts), workforceToolEntries (registry/workforce.ts:265).
- **Handler:** trainWorker (labour-management.ts), attemptCertification (workforce.ts:957).
- **Engine mutation:** Skill/certificate seams; payroll cost for training.
- **Scheduler / Night caller:** Certification consumed by spray and milking qualification gates.
- **Persisted state & invariants:** worker seams, certifications; ledger.
- **Observation / alert:** Exam outcome in result; enabling tool on failure.
- **Ledger / NAV settlement:** postLedgerEntry for paid training.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Two distinct tools (source-verified). |
| Reachable | Employed worker/cash (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Credentials gate dangerous work (source-verified). |
| Observable | Exam result disclosed (source-verified). |
| Settled | Payroll posted (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| attemptCertification has live registry caller | source-verified | tools/registry/workforce.ts:265 |
| Spray requires sprayer_applicator + wps_handler + spray_hand specialty | source-verified | tools/registry/field-work.ts:147 |
| Milking requires operatorQualifiedForOperation | source-verified | tools/livestock/registry-livestock.ts:995 |

## Notes

No additional stage-specific notes.
