# Stage 3 - Stress

Does a dry colony lose health and nectar gain through the published stress factor while forage is in dearth?

**Verdict: Partially functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `COLONY_WATER_STRESS_HEALTH_PER_TICK`, `COLONY_WATER_STRESS_NECTAR_FACTOR`, dearth constants. |
| Reachable | Yes | Both apply in the live apiary tick. |
| Executed | Source-verified | `src/farmbench/engine/bees.ts:1209-1258`. |
| Effective | Partial | Nectar is cut; health debits are offset by `updateColony`'s `+1` recovery. |
| Observable/recoverable | Yes | Health, water stress and dearth alerts are published; water/feed are the recovery tools. |
| Settled/durable | Yes | Health and population are persisted colony state. |
| Repeatable/economical | Partial | Repeats, but a watered versus unwatered health gap is not reliable. |

## Per-stage trace

- **Tool/schema:** `manage_bees` actions `water`, `feed`; no direct stress toggle.
- **Registration/availability:** `manage_bees` is the apiary mutation tool (`lat.md/tool-plumbing.md:31`).
- **Handler:** `updateColony` (`src/farmbench/engine/bees.ts:418`) and the stress post-pass in `src/farmbench/engine/bees.ts:1236-1258`.
- **Engine mutation:** `nectarFlow` is multiplied by `water.nectarFactor` (0.5 when stressed) (`src/farmbench/engine/bees.ts:1213-1223`). After `updateColony`, water loss subtracts `0.5` health and dearth loss subtracts `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)` (`src/farmbench/engine/bees.ts:1236-1252`).
- **Scheduler/Night caller:** apiary tick system.
- **Persisted state/invariants:** `healthPct`, `population`, `honeyKg`, `forageDearthTicks` are persisted on the apiary seam.
- **Observation/alert:** health, water stress, forage dearth and starvation alerts are published (`src/farmbench/engine/bees.ts:844-967`).
- **Ledger/NAV:** apiary `valueCents` is `hive value * population share * health share + syrup value` (`src/farmbench/engine/bees.ts:1448-1454`) and is summed into NAV (`src/farmbench/engine/scoring.ts:599-602`). Honey gain reaches harvested honey inventory.
- **Source symbols:** `updateColony`; `COLONY_WATER_STRESS_HEALTH_PER_TICK`; `COLONY_WATER_STRESS_NECTAR_FACTOR`; `FORAGE_DEARTH_HEALTH_PER_TICK`.
- **Evidence class:** source-verified.

## What works

A colony with an empty reserve loses half its nectar gain for the tick, and drought lowers the forage index through `droughtDesiccationFactor`, which cuts honey gain further. Dearth ticks accumulate and raise a starvation alert.

## What is broken or missing

Two defects weaken the health half of the lens:

1. `updateColony` grants `+1` health whenever mite load is below the damage gate (`src/farmbench/engine/bees.ts:440-445`). Water stress (`0.5`) and dearth stress (at most `0.25`) are applied afterwards, so one stressed tick nets `+0.5` health in the common case. A dry colony is not reliably worse off than a watered one. Finding `ENV73-H1`.
2. The dearth health term is `(1 - bloomMultiplier)`. When there is no field seam, `bloomMultiplier` stays 1, so a drought-driven dearth adds zero health loss even though `forageDearth` is true. Finding `ENV73-M1`.
