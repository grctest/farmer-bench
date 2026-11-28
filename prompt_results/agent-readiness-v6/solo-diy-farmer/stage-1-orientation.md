# Stage 1 — Orientation — solo do-it-yourself farmer

**Verdict: Fully functional. Evidence: source-verified.**

The solo owner must see hours, fatigue, blocked capabilities, payable wall, queue state, resume conditions and next enabling tools without a crew view.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Engine / observation | Evidence |
|---|---|---|---|---|
| Exposed | `get_observation`, `get_action_capacity`, `get_owner_status`, `get_work_orders`, `get_profit_levers` | registered across observe/scheduler/labor groups | `engine/observe.ts#buildObservation`, `wellbeing-system.ts#ownerStatusPayload` | source-verified |
| Owner readout | `get_owner_status` | phase-free | `recoveryDaysRemaining`, `condition`, `blockedCapabilities`, `capacityMultiplier` (`:434–492`) | source-verified (SOLO-02 resolved) |
| Capacity | `get_action_capacity` | registered | `engine/scheduler/capacity.ts#capacityResourcesForState` from owner hours + serviceable fleet | source-verified |
| Queue | `get_work_orders` | registered | resume conditions and `autoCancelPausedDays` (`registry/scheduler.ts:1099,1128`) | source-verified |
| Advice | `crewHint` / opportunities | `engine/profit-opportunities.ts` | may point at `hire_worker` without `optionalAdvice` flag (SOLO-05) | source-verified |

## Trace

- **Exposed / reachable:** all orientation tools provider-visible and phase-free; no crew prerequisite.
- **Executed / effective:** read-only; capacity and owner state derived from persisted truth.
- **Observable / recoverable:** payable wall, queue and resume conditions published; rejection codes specific.
- **Settled / durable / repeatable:** no mutation; stable across ticks.

## What works
Owner recovery disclosure is now complete; no hidden fatigue state blocks planning.

## What is broken or missing
No orientation-stage finding. `crewHint` optionality (SOLO-05) is a profit-lever issue (stage 7).

## How to fix
See SOLO-05 (label `crewHint` entries `optionalAdvice: true`).
