# Stage 4 - Queen failure

**Agent goal:** queenless population loss is real and `manage_bees requeen` recovers a failed queen.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `manage_bees action=requeen` (requires `inventoryLotId` of `requeening`, unit `colony`) |
| Registration / availability | dispatched at `src/farmbench/tools/livestock/registry-livestock-bees.ts:212` |
| Handler | `manageBeesRequeue` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:834`) |
| Engine mutation | checkpoint failure sets `queenStatus = 'queenless'`; queenless mortality applied in `updateColony`; recovery grows population to cap |
| Scheduler / Night caller | apiary TickSystem, morning checkpoints at days 30/120/240 (`src/farmbench/engine/bees.ts:1073`) |
| Persisted state / invariants | `queenStatus`, `requeenUntilTick`, `queenPopulationRecoveryCap`; invariant ties `recovering` to a tick (`src/farmbench/engine/state/invariants-livestock.ts:387`) |
| Observation / alert | `queenless` alert names `manage_bees action:requeen` (`src/farmbench/engine/bees.ts:916`) |
| Ledger / NAV | queen purchase debits `veterinary`, credits `inventory` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:939`) |
| Source symbol | `src/farmbench/engine/bees.ts:1073` (checkpoints), `src/farmbench/catalog/data/apiary/apiary.json:24` |
| Evidence class | source-verified |

## Trace

`annual_queen_failure_probability` (0.175) is spread across three checkpoints as
`1 - (1 - p)^(1/3)` (`src/farmbench/engine/bees.ts:1074`). A failed queen makes the colony
queenless and applies `queenless_population_loss_per_week` (0.075) as a per-tick mortality rate
(`src/farmbench/engine/bees.ts:1096`).

`requeen` refuses unless the colony is active and `queenless`, consumes one `requeening` unit,
sets `recovering` with `requeenUntilTick = ticks + requeening_recovery_days * 4`, and caps
recovery at `starting_population` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:917`).
On the tick the recovery ends, the engine flips the colony back to `queenright`
(`src/farmbench/engine/bees.ts:1065`).

Checkpoints are calendar-day keyed, not colony-age keyed: a colony established after a checkpoint
misses that draw, so late-start colonies under-realise annual failure (F37-4). The prompt note
about a "day-1 queen checkpoint" does not match current code (F37-3).

## Stage gates

- Exposed: yes.
- Reachable: yes, if a queen product is in inventory.
- Executed: yes.
- Effective: yes - queenless loss and recovery both mutate state.
- Observable/recoverable: alert + requeen action.
- Settled/durable: persisted with invariants.
- Repeatable/economical: real queen cost.

**Verdict: fully functional** (checkpoint cadence is a calibration nit).
