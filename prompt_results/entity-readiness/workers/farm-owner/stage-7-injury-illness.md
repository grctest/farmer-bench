# Stage 7 — Safety, PPE, injury and illness (owner)

Scope: verify `rollInjury` can injure the owner and `isOwnerUnavailable` gates work during recovery/immobility. `source-verified`; work-gating fix reproduced; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Owner injury roll | `rollOwnerInjury` (`labor-system.ts` near `:380-490`), private `rollInjury` (`:184`) | source-verified | injury seam with recovery days |
| Unavailability gate | `isOwnerUnavailable` (`wellbeing-system.ts:420-425`) → `isOwnerAvailableForWork` (`owner-health.ts:21-35`) | source-verified | retired/deceased, ill-with-days, injured block work |
| Recovery constants | `OWNER_RECOVERY_DAYS` / `OWNER_IMMOBILE_DAYS` (`wellbeing-system.ts:368,375`) | source-verified | 7/21/45 and 4/14/30 by severity |
| Capacity impact | `ownerCapacityMultiplier` (`:389-401`), `ownerWorkOutcome` (`labor.ts:573-586`) | source-verified | ill work at lifecycle factor; terminal 0 |
| Scheduler gate | `operatorQualifiedForOperation` (`scheduler/index.ts:280-289`) | source-verified | unavailable owner cannot be booked |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `rest_until_fit` (dispatcher-owned) |
| Registration / availability | dispatcher/observe registries |
| Handler | dispatcher action; injury seeded at Night |
| Engine mutation | injury/wellbeing seams written in Night pass |
| Scheduler/Night caller | `advanceOwnerWellbeingTick` (`labor-system.ts:1259`) |
| Persisted state / invariants | injury seam persists across ticks |
| Observation / alert | `ownerStatusPayload` publishes condition/recovery/blockedCapabilities; alert names recovery |
| Ledger/NAV settlement | disability sick pay posted at Night when covered |
| Evidence class | source-verified (no runtime probe) |

## Findings

No injury-gate finding; `rollInjury` privacy is OWN-06 citation drift. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: injured owner with 3 recovery days is unbookable and reports `recovering`.
- Negative: no injury seam → available; safe draw applies no injury.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-06`. No runtime provider or full suite was run.
