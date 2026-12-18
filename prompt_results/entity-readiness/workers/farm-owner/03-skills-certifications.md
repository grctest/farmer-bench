# Stage 3 - Skills, certifications and training exemption

Verdict: **Partial** (the exemption is a real engine branch and no phantom certs reach the owner; owner skill/performance is never priced).

Fixed context: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| The owner is exempt from hired certification gates | source-verified | `scheduler/index.ts#operatorQualifiedForOperation` (282-298): for `W-owner`, only fatigue and the haul CDL distance gate are checked; sprayer/WPS/specialty/skill/onboarding gates are skipped | Holds: a real branch, not a caller boolean. |
| The exemption is in the scheduler, shared by booking and dispatch | source-verified | Same function is called by `registry-work-order-activation.ts` (through the activation path), `delegation.ts` registry `delegate_work_order` (297), and `scheduler/index.ts` dispatch (941, 1283-1374, 1807, 1909-1919, 2256) | Holds. |
| CDL gate still applies to the owner | source-verified | `operatorQualifiedForOperation` 284-296: `cdlGateForHaul({ distanceKm, exemptMiles: FARM_CDL_EXEMPT_MILES, certifications: [] })` | Holds. |
| `attemptCertification`/`CERT_EXAM_IDS` cannot create phantom owner certs | source-verified | `workforce.ts#attemptCertification` (1032-1040) resolves `workerById`; `workerById` (235-237) reads `labour.workers` only; `CERT_EXAM_IDS` (1180-1187) are earned exam ids. The tool path `registry/workforce.ts` dispatches `certify` to it | Holds: the owner returns `UNKNOWN_WORKER`. |
| `trainWorker` cannot train the owner | source-verified | `labour-management.ts#trainWorker` (508-535) takes a `WorkerState`; `registry/labor-training.ts` (34-38) looks the id up in `labour.workers` and returns `UNKNOWN_WORKER` otherwise | Holds. |
| The exemption does not leak to hired workers | source-verified | The certified branches after the owner early return apply `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION`, specialty, skill floor and the CDL gate with the worker's own `certifications` (330-386) | Holds. |
| The owner cannot be fired or promoted to another role | source-verified | `registry/labor.ts` 775 (`promote_worker` rejects owner), 1064-1069 (`fire_worker` rejects owner); `delegation.ts#assignReport` 238 (`INVALID_REPORT`) | Holds. |
| Owner skill affects settlement | source-verified | `workforce.ts#workerSkillFactor` returns 1 for the owner; it is called by `crop-completion-harvest.ts` (1379) and `registry-livestock.ts` (1747) | Does not hold (OWN-08). |

## Complete trace

| Layer | Exact symbol | Detail | Status |
|---|---|---|---|
| Tool/schema | `manage_workforce` (`registry/workforce.ts#workforceToolEntries`) with `certify`/`specialty`; `train_worker` (`labor-training.ts`); `hire_worker` refuses declared certs (`registry/labor.ts` 499-509) | Owner has no role in these | Exposed |
| Availability predicate | `operatorQualifiedForOperation` owner branch | Exempt from certs; CDL gate | Partial |
| Handler | `workforce.ts#attemptCertification`, `labour-management.ts#trainWorker` | Reject non-crew ids | Executed |
| Engine mutation | `worker.certifications`, `worker.skill`, worker seam specialty | Only hired workers | Safe |
| Scheduler/Night caller | `runNightDomainPasses` -> `advanceDelegationNight` -> `advanceStandingDuties`; performance pass | Owner untouched | Safe |
| Persisted state/invariants | `assertDelegationState`, worker seam bounds | Owner record illegal | Holds |
| Observation | `readiness.crew` lists hired hands only | Owner absent from crew readiness | Observable |
| Ledger/NAV | exam fee posts to professional fees for hands only | No owner posting | Unpriced |
| Evidence class | source-verified; runtime not re-probed | | |

## Findings

- OWN-08 (Medium): `workerSkillFactor(state, 'W-owner')` is neutral `1`; the owner's fatigue or performance never changes harvest/milking settlement even though the generic helper is documented as skill/performance/fatigue sensitive.

## Notes

`hire_worker` reserves certifications at hire (`rawCerts` must be empty), but the owner never hires. No code path writes a certification onto a synthetic owner.
