# Stage 3: Skills, certifications and training exemption

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Real exemption branch | `operatorQualifiedForOperation` owner branch (`scheduler/index.ts:271-289`) | source-verified | owner skips hired cert/specialty/skill checks but still passes fatigue, injury, road rule |
| Termination gates | `isOwnerUnavailable` (`wellbeing-system.ts:420-425`) → `isOwnerAvailableForWork` (`owner-health.ts:21-35`) | source-verified | retired/deceased/ill-with-days block booking |
| No phantom certs | `attemptCertification` (`workforce.ts:957`), `CERT_EXAM_IDS` (`:1104`), `trainWorker` (`labour-management.ts:514`) | source-verified | all operate on employed hired workers, never `W-owner` |
| Owner cannot change role | `hire_worker` reserves owner id (`tools/registry/labor.ts:320-326`); `promote_worker`/`fire_worker` target employed hands | source-verified | no role-string mutation path for owner |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Owner qualification is an internal branch of the scheduler gate, not a caller boolean; `manage_workforce`/`hire_worker` tools are the only cert/training surfaces. |
| Reachable | A planted work order with an owner operator reaches the gate through `start_work_order`/dispatch. |
| Executed | Dispatcher → scheduler binding checks `operatorQualifiedForOperation` at creation and progress. |
| Effective | Owner can drive/spray without hired certs; hired hands still need `SPRAY_REQUIRED_CERTIFICATION`/`WPS_REQUIRED_CERTIFICATION` (`scheduler/index.ts:178-184,372-377`). |
| Observable/recoverable | `get_worker_exposure`/readiness view publishes role, skill, fatigue, certs; blocked owner day names `rest_until_fit` or hire. |
| Settled/durable | Certification records persist on hired `WorkerState`; owner state has no cert seam to leak into. |
| Repeatable/economical | Deterministic gate behavior; no run executed. |

## Stage-specific trace

The owner exemption is a source branch, not caller-supplied: `operatorQualifiedForOperation` returns early for `W-owner` after availability/fatigue/road checks (`scheduler/index.ts:271-289`), before the hired-hand skill and certification checks (`:311-393`). `attemptCertification` charges a seeded exam on the `labour.cert` stream (`workforce.ts:957`) and writes to a worker id found via `workerById` — the owner is not in `state.labour.workers`, so no phantom cert can be granted.

## Stage findings and fixes

No finding unique to this stage. Terminal work-gating is now explicit via commit `d65e9624` (now-fixed context in `findings-and-fixes.md`).

## Positive / negative regression scenarios

- Positive: an uncertified owner binds a spray work order when healthy and below fatigue 90.
- Negative: a hired operator without sprayer_applicator/wps_handler fails the spray gate with a specific code.
- Probe status: **not run**.
