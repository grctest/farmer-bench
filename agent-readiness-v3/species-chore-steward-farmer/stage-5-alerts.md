# Stage 5 — Alerts

## Intended behavior

Due-work alerts should drive the next chore before neglect or predation bites. `[[livestock-systems#Species-specific husbandry]]` says `[[src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts]]` "drives due-work alerts"; `[[livestock-systems#Predation and barn hygiene]]` says `predationAlerts` feeds `[[src/farmbench/engine/observe.ts#buildObservation]]`; `[[community-welfare#Animal care]]` defines the neglect bar. `[[tools#Observations]]` promises alerts, deadlines and notices in one agent-visible view.

## What works now

- Both alert producers are wired into the single observation alert list: `...speciesChoreAlerts(state)` at `src/farmbench/engine/observe.ts:920` and `...predationAlerts(state)` at `src/farmbench/engine/observe.ts:932`. There is no numeric cap on the assembled list, so low-severity chore alerts are not dropped by higher-priority ones (`src/farmbench/engine/observe.ts:909-945`).
- `speciesChoreAlerts` computes staleness by absolute day ordinal (`yearIndex * 365 + day`) against each chore's `intervalDays` (`src/farmbench/engine/species-husbandry.ts:194-260`). Alerts fire on first opportunity (`last === undefined`) and whenever the interval has elapsed.
- Seed-1 probe: after registration the observation alerts contained `species:H-001:check_brooder` and `species:H-001:manage_litter`, each `severity: 'low'`, with messages naming the chore and herd.
- Predation alerts cover low bedding, high pest count and the last three kill events (`src/farmbench/engine/predation.ts:490-536`); a seed-1 night pass moved bedding 90 → 88.5, the decay that eventually triggers `predation:bedding:*` at `<60`.

## What is broken or missing now

- **Alerts require prior registration (SC-06).** `speciesChoreAlerts` skips herds whose `speciesDetail` is undefined (`src/farmbench/engine/species-husbandry.ts:208-210`). The seed-1 observation had zero species alerts before registration; an agent that does not know to register first gets no due-work signal at all.
- **`collect_eggs` is deliberately excluded.** `if (profile.species !== detail.kind || choreId === 'collect_eggs') continue;` (`src/farmbench/engine/species-husbandry.ts:212`). The one daily chore that actually creates saleable product is never advertised as due, even though it has a per-day precondition and a real cash cost.
- **No cost or health effect in the alert.** Messages are `"<label> due on <herdId>"` with `severity: 'low'` (`src/farmbench/engine/species-husbandry.ts:249-256`). The persona cannot tell from the alert that a brooder check buys +1 health for 900c while egg collection buys ~5 eggs for 700c, so it cannot prioritise economically.
- **Species alerts do not precede neglect — they are a different system.** `herdIsNeglected`/`careStatus` are derived solely from the care ledger (`src/farmbench/engine/care.ts:213-257`), which species chores never touch (SC-04). A chore-perfect agent sees species alerts satisfied while the `careStatus` reasons stay empty and health falls to 46 by day 3 in the probe.
- **Barn hygiene is a separate alert family.** Low litter condition never appears in alerts because `litterConditionPct` has no decay and no threshold check; only `predation.beddingConditionPct` feeds `predationAlerts`. The litter chore is therefore invisible to the alert system.

## Fixes

1. Emit due-work alerts for eligible herds regardless of registration, with `enablingTool: 'register_species_detail'` when `speciesDetail` is missing, so alerts lead rather than follow registration.
2. Remove the `choreId === 'collect_eggs'` exclusion (or add a dedicated daily-egg alert) so the revenue-producing chore is scheduled.
3. Add `costCents`, `healthDelta`, `intervalDays`, `daysSince` and `choreId` to the alert `data`, and raise severity to `medium` when `healthPct` is low or the product pool is empty.
4. Add a low-litter alert sourced from `speciesDetail.litterConditionPct`, and add feed/water-low alerts from `feedReserveKg`/`waterReserveL` (with `husbandry_task` as the enabling tool), so the alert layer covers the effects that actually move health.
