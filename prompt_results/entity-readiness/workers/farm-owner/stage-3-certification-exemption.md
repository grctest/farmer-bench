# Stage 3 — Skills, certifications and training exemption (owner)

Scope: verify the owner certification exemption is a real scheduler branch, not a caller boolean, and cannot leak phantom certs or role changes. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Real exemption branch | `operatorQualifiedForOperation` (`scheduler/index.ts:280-289`) | source-verified | owner early-returns after availability/fatigue/road gates |
| Hired cert gates intact | `SPRAY_REQUIRED_CERTIFICATION` / `WPS_REQUIRED_CERTIFICATION` (`:372-377`) | source-verified | still enforced for hired operators |
| Terminal gates | `isOwnerUnavailable` (`wellbeing-system.ts:420-425`) → `isOwnerAvailableForWork` (`owner-health.ts:21-35`) | source-verified | retired/deceased/ill-with-days block booking |
| No phantom certs | `attemptCertification` (`workforce.ts`), `trainWorker` (`labour-management.ts`) | source-verified | operate only on employed hired workers |
| No role mutation | `hire_worker` reserved-id guard, `promote_worker`/`fire_worker` target hired hands | source-verified | owner cannot be fired or promoted |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, `hire_worker`, `start_work_order` |
| Registration / availability | workforce/labor/scheduler registries |
| Handler | inline handlers; exemption is internal to scheduler gate |
| Engine mutation | cert/training writes target hired `WorkerState` only |
| Scheduler/Night caller | `operatorQualifiedForOperation` at bind and progress |
| Persisted state / invariants | owner has no cert seam to leak into |
| Observation / alert | readiness view publishes role/skill/certs for hired hands |
| Ledger/NAV settlement | certification exam charge applies only to hired hands |
| Evidence class | source-verified (no runtime probe) |

## Findings

No stage-specific finding. Terminal work-gating is fixed and still reproduces (see `findings-and-fixes.md`).

## Regression scenarios

- Positive: an uncertified but healthy owner binds a spray work order.
- Negative: a hired operator without sprayer_applicator/wps_handler fails the spray gate.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
