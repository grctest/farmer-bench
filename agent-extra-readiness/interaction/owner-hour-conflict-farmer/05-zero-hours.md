# Stage 5 — Zero hours

## Question

Does unavailability collapse the owner's available hours to zero so any off-farm request conflicts?

## Intended contract (docs)

`lat.md/community-welfare.md#Owner wellbeing:47` says injury/illness is lost owner labor so hiring cover applies; `src/farmbench/engine/wellbeing-system.ts:304-309` states that while `unavailable` the owner cannot be booked for field work and "off-farm income is forced to zero"; `src/farmbench/engine/ancillary-income.ts:81-91` says an injured owner earns nothing. `lat.md/enterprise-economics.md#Ancillary income:11` expects the cap/hours bound to be enforced by the tool.

## Observed `--seed 1` hour budget

| Owner state | `capacityMultiplier` | `ownerHoursAvailable` | Booking result | Source |
|---|---|---|---|---|
| healthy (no seams) | 1 | 12 | `OK` at 7h | probe `healthyBaseline` |
| injury seam `unavailable:true` | 0 | 0 | `CAPACITY_EXCEEDED`, `ownerHours:7` | probe `injured.result` |
| recovering (sev 2, 10 nights left) | 0.29 | 12 | `OK` at 12h, `CAPACITY_EXCEEDED` at 13h | probe `convalescentHourBoundary` |
| lifecycle `ill` (no injury seam) | reported 1 by status tool, 0 by observation | **12** | `OK` at 7h, +6000c | probe `illLifecycle` |

## What works

- For an explicit injury seam the collapse is real and observable in the refusal payload: `injured.result = {code:'CAPACITY_EXCEEDED', ownerHours:7, ownerHoursAvailable:0}`. The chain is `src/farmbench/tools/registry/finance.ts:1806-1810` (available ⇒ 12, unavailable ⇒ 0) → `ownerHourConflict(7, 0)` at 1816 → refusal at 1818-1822. No cash, no custom-work account movement, no notice, no `ancillary` seam write (probe before/after identical).
- The same seam also zeroes field-work capacity through a *different* live chain: `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:74-76` and `#availableCrewHours:106` multiply by `ownerCapacityMultiplier`, which returns 0 for `unavailable:true` (`wellbeing-system.ts:387-399`). `src/farmbench/engine/scheduler/index.ts:190,359,1020` blocks owner operators via `isOwnerUnavailable`.
- The observation publishes the zero-capacity state: `injured.observationOwner = {unavailable:true, laborFactor:0, capacityMultiplier:0, condition:'unavailable', expectedRecoveryDay:22, blockedCapabilities:['heavy_machinery']}` plus an `owner:recovery` alert.

## What is broken or missing for an AI agent

- **Illness does not collapse hours.** With `ownerLifecycle.status:'ill'` and no injury seam, `finance.ts:1806-1807` still yields `ownerAvailable:true` and 12 hours, so a 7-hour request is accepted (stage 4). The observation says `laborFactor:0` while the status tool says `capacityMultiplier:1`; the tool that actually settles cash uses neither.
- **Partial capacity is not a partial hour budget.** `ownerCapacityMultiplier` returns 0.29 for the convalescent probe, but `OWNER_ANCILLARY_HOURS_AVAILABLE` (`finance.ts:98`) is a flat 12, so the recovering owner may still take a full 12-hour off-farm day. `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:74-76` already has the multiplier for field work; the ancillary path simply does not use it.
- **No published source for the number 12.** It is not `SUSTAINABLE_DAILY_HOURS` (10, `wellbeing-system.ts:12`), not derived from owner-hours demand, and not in the observation (`orientation.ownerView:null` on opening).

## Fix

1. Replace the flat constant with a state-derived budget: `const ownerHoursAvailable = ownerAvailable ? Math.max(0, Math.floor(OWNER_ANCILLARY_HOURS_AVAILABLE * ownerCapacityMultiplier(seam))) : 0`, and subtract scheduled owner-hour demand from `phaseCapacity`.
2. Compute `ownerAvailable` from `isOwnerUnavailable(seam, lifecycle)` so `ill` also yields 0 (stage 4 finding F1).
3. Publish `ownerHoursAvailable` in `buildObservation` and add `--seed 1` regressions for injured (0h), convalescent (<12h) and ill (0h) states.

## Evidence citations

`src/farmbench/tools/registry/finance.ts#OWNER_ANCILLARY_HOURS_AVAILABLE:98`, `#record_ancillary_income:1806-1823`; `src/farmbench/engine/ancillary-income.ts#ownerHourConflict:72-79`; `src/farmbench/engine/wellbeing-system.ts#ownerCapacityMultiplier:386-399`, `#isOwnerUnavailable:417-424`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:74-76`, `#availableCrewHours:106`; `--seed 1` probes `injured`, `illLifecycle`, `convalescentHourBoundary`; `lat.md/community-welfare.md#Owner wellbeing:43-47`.
