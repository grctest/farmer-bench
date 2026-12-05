# 107 Stage 1 — Risk accrual

**Stage verdict: FULLY FUNCTIONAL (source-verified).** Seeded Night risk
from worked hours/exposure reduces owner availability through one
predicate; no caller label can fabricate or clear an injury.

## Evidence matrix

| Gate | Evidence | Exact symbol |
|---|---|---|
| Exposed | `get_owner_status` (observe, phase `*`) publishes band, fatigue/stress/sleepDebt, injury risk, recovery days, blocked capabilities, capacity multiplier. | `tools/registry/observe.ts#get_owner_status`; `wellbeing-system.ts#ownerStatusPayload` |
| Reachable | Exposure recorded only via tool choke `resolveOwnerExposure` (hazardous tool actions); ordinary nights never onset illness without cause (severe-injury escalation only). | `owner-exposure.ts#resolveOwnerExposure`, `#appendOwnerExposure`, `#ownerExposureHazard` |
| Executed | Night `advanceOwnerWellbeingTick` (owner-only farms included) → `advanceOwnerWellbeing(hours, nightHours, distress)` → `rollOwnerInjury`: `p = min(0.5, ownerInjuryProbability × exposure.multiplier × ppeFactor)`, seeded draw on `labor` stream; rested/no-op owners never roll. | `labor-system.ts#advanceOwnerWellbeingTick`, `#rollOwnerInjury`; `wellbeing-system.ts#advanceOwnerWellbeing`, `#ownerInjuryProbability` |
| Effective | Probability = 0.002 + fatigue/sleepDebt/overload/night/health terms, cap 0.5. On hit: seam `{unavailable, severity, kind, cause, recoveryDaysRemaining (7/21/45), blockedCapabilities}`, `OWNER_INJURY` notice, dispatcher blocks capability tools. `ownerWorkOutcome` zeroes retired/deceased hours. | `wellbeing-system.ts#OWNER_RECOVERY_DAYS`; `dispatcher.ts` capability gate (`OWNER_CAPABILITY_BLOCKED`) |
| Observable | `OWNER_INJURY` notice names cause + blocked bookings; observation owner view carries status/recovery/capacity; `get_owner_status` carries lifecycle outcome for ill/retired/deceased. | `labor-system.ts`; `observe.ts` owner view |
| Settled/durable | Injury seam persists across ticks/phases; recovery decrements deterministically (immobile 4/14/30d → convalescent ramp via `ownerCapacityMultiplier`); exposure events consumed once (`consumeOwnerExposure`). Disability sick pay posts Nightly once waiting period met (here as income offset, Stage 4). | `labor-system.ts` recovery branch; `wellbeing-system.ts#ownerCapacityMultiplier` |
| Repeatable/economical | Re-injury after recovery re-rolls from the same seeded seam; hero schedules (≥5 overload days) raise slip/injury rates — risk is priced, not free. | `heroScheduleDetected`, `workOrderSlipRate` |

## Trace

Work orders/chores (hours by operator) → Night `advanceOwnerWellbeingTick`
→ fatigue/stress update → `rollOwnerInjury` (seeded) → persisted
`ownerInjury`/`ownerExposure` seams → dispatcher capability choke +
`scheduler/index.ts#operatorQualifiedForOperation` (W-owner refused) →
observation. Caller-forged values: hours come from order/chore accounting,
exposure from tool choke events — neither is a free-form tool argument.
