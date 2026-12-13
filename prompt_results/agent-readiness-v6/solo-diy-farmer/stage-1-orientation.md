# Stage 1 - Orientation

Question: does the solo owner see hours, fatigue, the payable wall, queue state, resume conditions and next enabling tools without a crew view?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Observation | `get_observation` | `buildObservation`, owner status | `src/farmbench/engine/observe.ts:4042-4050`, `:3779` |
| Action capacity | `get_action_capacity` | `ownerHoursStatusForState`, phase capacity | `src/farmbench/engine/labor-system.ts:143-160`; `scheduler/capacity.ts:567-585` |
| Owner status | `get_owner_status` | `ownerStatusPayload` | `src/farmbench/engine/wellbeing-system.ts:389-450`; `tools/registry/observe.ts:1510`, `:1703` |
| Work orders | `get_work_orders` | order rows | `src/farmbench/tools/registry/scheduler.ts` |
| Profit levers | `get_profit_levers` | validated opportunities + prerequisites | `src/farmbench/tools/registry/profit-levers.ts:21-80` |
| Crew hint | observation | `crewStrategyHint` | `src/farmbench/engine/labour-management.ts:159-170` |
| Fatigue capacity | capacity | `fatigueCapacityMultiplier` | `scheduler/capacity.ts:420-440` |
| Owner bands | constants | max 12h/day, 1.5x overtime | `src/farmbench/engine/labor.ts:488-491`; `catalog/data/labour/labour.json:25` |
| Sustainable budget | wellbeing | 10h/day | `src/farmbench/engine/wellbeing-system.ts:12` |

## What works

- Owner hours are published against one authority: hours used today, the 10-hour sustainable budget, the 12-hour cap, the overtime multiplier, remaining hours and a projection after binding one more order (`labor-system.ts:143-160`).
- The observation carries the owner status payload (fatigue, stress, sleep debt, guardian-dog risk) and the crew hint, which explicitly says a solo run is viable and hiring is optional.
- Capacity includes fatigue, slip risk and sleep debt, so an exhausted owner has less effective capacity.
- `get_profit_levers` lists opportunities with prerequisites, and `get_work_orders` exposes queue state.

## What is broken or missing

- **The owner hour cap is a readout, not a gate in interactive phases.** `availableOperatorIds` only computes an overtime check at Night; during Morning/Afternoon/Evening the owner is always bindable regardless of `ownerHoursUsed` (`scheduler/index.ts:1906-1935`).
- **The Night overtime ceiling conflates a pay rate with an hours allowance.** `ownerOvertimeBand = ownerHoursCap * ownerOvertimeMultiplier` = `12 x 1.5 = 18` hours, so the owner may be bound past the published 12-hour day (the comment says the band excludes that). `ownerOvertimeMultiplier` is the 1.5x pay rate, not an hours multiplier.
- `get_work_orders` and `get_action_capacity` were verified as registered; their exact fields were not exhaustively traced.

## Verdict for this stage

Partially functional: the readout is complete and honest, but the cap it reports is not the cap the scheduler enforces.

## Fixes

1. Gate binding on `ownerHoursUsed + HOURS_PER_ORDER_PHASE_TICK <= ownerHoursCap` in every phase (overtime is the paid band above the cap, not an 18-hour allowance), or publish the real ceiling.
2. Add a `get_action_capacity` row per phase showing binder headroom.

## Regression scenarios

- Positive: at 12 bound hours the owner can no longer bind a new order in the same day.
- Negative: a caller cannot raise the owner's hours or overtime band.
