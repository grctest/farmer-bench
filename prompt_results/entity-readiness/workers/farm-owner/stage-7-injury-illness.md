# Stage 7: Safety, PPE, injury and illness

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only farm, 365 days. **Stage verdict: Functional.** Evidence: source-verified; gating partly committed-artifact. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner injury roll | `rollOwnerInjury` (`labor-system.ts:338`), `rollInjury` private (`:184`) | source-verified | injury seam created with recovery days |
| Unavailability gate | `isOwnerUnavailable` (`wellbeing-system.ts:420-425`) → `isOwnerAvailableForWork` (`owner-health.ts:21-35`) | source-verified + committed-artifact | blocks retired/deceased and ill/injured with days remaining |
| Recovery constants | `OWNER_RECOVERY_DAYS`/`OWNER_IMMOBILE_DAYS` (`wellbeing-system.ts:368-375`) | source-verified | severity-keyed day counts |
| Capacity impact | `ownerCapacityMultiplier`, `ownerWorkOutcome` (`labor.ts:425-439`) | source-verified | ill owners work at lifecycle factor; retired/deceased 0 |
| Scheduler gate | `operatorQualifiedForOperation` (`scheduler/index.ts:271-289`) | source-verified | unavailable owner cannot be booked |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `rest_until_fit` tool is dispatcher-owned; safety/PPE notices flow through observation. |
| Reachable | Injury is seeded at Night, not caller-forged; recovery is observable and time-bounded. |
| Executed | `rollOwnerInjury` writes the seam; `isOwnerUnavailable` is consulted by booking and status. |
| Effective | Unavailable owner frees no silent no-op: work queues/gates and `coverageHint` suggests hired cover (`observe.ts:2734-2738`). |
| Observable/recoverable | `get_owner_status` publishes condition, `recoveryDaysRemaining`, `blockedCapabilities`; `rest_until_fit` enables recovery. |
| Settled/durable | Injury/wellbeing seams persist through Night (`labor-system.ts:386` etc.). |
| Repeatable/economical | Deterministic injury draw; no run executed. |

## Stage-specific trace

The Nov-28 change (`d65e9624`, **committed-artifact**) replaced the old two-line `isOwnerUnavailable` with a delegation to `isOwnerAvailableForWork`, which returns false for `retired`/`deceased`, for `ill` with `illnessDaysRemaining > 0`, and for injury `unavailable === true` with recovery days remaining. This strengthens the work gate; the observation-side gap (OWN-02) remains because `ownerStatusPayload` has no lifecycle input.

## Stage findings and fixes

No injury-gate finding; `rollInjury` privacy is OWN-06/FOR-03 citation drift. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: an injured owner with 3 recovery days is blocked from booking and reports `recovering`.
- Negative: an owner with no injury seam and no illness is available; a safe draw applies no injury.
- Probe status: **not run**.
