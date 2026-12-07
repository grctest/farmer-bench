# Stage 3 - Feed shortfall

**Agent goal:** running out of feed actually kills or weakens colonies, and the feed ETA is truthful.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=feed` (requires `inventoryLotId`, `quantityKg` of `sugar-syrup`) |
| Registration / availability | dispatched in `manageBeesCore` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:209`) |
| Handler | `manageBeesFeed` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:293`) |
| Engine mutation | per-tick ration draw from honey and syrup; deficit accrual; starvation health/population loss; day-60 and day-365 shortfall assessment |
| Scheduler / Night caller | apiary TickSystem every tick; assessments on day 365 and day 60 at night (`src/farmbench/engine/bees-winter-storage.ts:56`) |
| Persisted state / invariants | `syrupReserveKg`, `syrupReserveValueCents`, `winterFeedDeficitKg`, `starvationTicks`, `beeFeedTicksRemaining` |
| Observation / alert | feed-ETA alert when `beeFeedTicksRemaining < 56` (`src/farmbench/engine/bees.ts:924`) |
| Ledger / NAV | consumption debits `feed`, credits `apiary` (`src/farmbench/engine/bees.ts:1543`); feeding moves `inventory` -> `apiary` |
| Source symbol | `src/farmbench/engine/operational-rule-helpers.ts:78` (`beeFeedTicksRemaining`), `src/farmbench/engine/bees-winter-storage.ts:56` |
| Evidence class | source-verified |

## Trace

Outside the nectar season (days 241-365 and 1-59) each tick consumes
`(calibratedRationKg / winterPhaseCount) * 4` from honey, then syrup
(`src/farmbench/engine/bees.ts:1350`). The 15 kg target over 736 winter ticks gives ~0.0815 kg/day.
When `beeFeedTicksRemaining(honey + syrup, dailyRation) <= 0`, up to 28 grace ticks apply
`-0.25` health and `population * 0.998` per tick
(`src/farmbench/engine/bees-winter-storage.ts:77`).

At the autumn (day 365) and spring (day 60) night assessments, the shortfall fraction
`min(1, deficit / calibratedRationKg)` is charged as `shortfall * 100` health points and a
proportional population cut, then the deficit is cleared
(`src/farmbench/engine/bees-winter-storage.ts:58`). The winter-loss draw snapshots the deficit
*before* this settlement so extra syrup genuinely saves lives
(`src/farmbench/engine/bees.ts:1375`).

The alert threshold is a hard-coded 56 ticks rather than being derived from the ration or days
left to winter (F37-6).

## Stage gates

- Exposed: yes (`feed` action, ETA alert).
- Reachable: yes.
- Executed: yes.
- Effective: yes - starvation and the window assessments change health and population.
- Observable/recoverable: ETA is visible and feeding is the recovery action.
- Settled/durable: deficit and starvation ticks persist and clear at assessment.
- Repeatable/economical: yes, feeding costs real syrup value.

**Verdict: fully functional** (with the alert-threshold nit).
