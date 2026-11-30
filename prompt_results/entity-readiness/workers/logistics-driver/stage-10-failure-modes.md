# Stage 10 — Failure modes

Scope: verify no-show, injury, quit, CDL failure, overload, frost axle, fuel, queue timeout and failed review fail specifically without losing inventory or minting cash. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-show/injury/quit | `noShowProbFor`, private `rollInjury` (`labor-system.ts:184`), `resignationRisk` (`crew-morale.ts`) | source-verified | availability removed; load queued |
| CDL failure | `cdlGateForHaul` (`task-assignments.ts:302`) | source-verified | specific code |
| Overload/axle/GVW | `haulLoadGate` (`crop-haul.ts:59-124`), `axleLimitLb` | source-verified | specific codes |
| Fuel reserve | preflight gate (`registry-work-order-activation.ts:951-986`) | source-verified | `FUEL_RESERVE_INSUFFICIENT` |
| Failed review | `verifyTask` (`delegation.ts:268-272`) | source-verified | fails closed, owner-only for critical |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | guard/logistics/delegation tools |
| Registration / availability | public args + persisted state |
| Handler | guards precede inventory/fuel/cash mutation |
| Engine mutation | load stays queued or reassignable; no phantom delivery |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | exact gate named with enabling tool |
| Ledger/NAV settlement | no cash mint on any rejection |
| Evidence class | source-verified (no runtime probe) |

## Findings

LG-03 (Medium), LG-06 (High, probe). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: an injured driver's load stays queued and is reassigned.
- Negative: overload/frost breach/empty fuel/failed review leave inventory and cash unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LG-03`, `LG-06`. No runtime provider or full suite was run.
