# Stage 7 — Profit

Does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | repair cost in tool data (`infrastructure.ts:1050`) |
| Reachable | Yes | `repair_tile` |
| Executed | Yes | ledger posted on repair (`infrastructure.ts:990-1001`) |
| Effective | Partial | repair cost real; waterway damage irreversible |
| Observable | Yes | `repairCostCents`, `restoredDrainageMmPerDay` |
| Settled/durable | Yes | ledger + cash updated |
| Repeatable/economical | Partial | cost per blowout vs ongoing sediment loss |

## Trace

Repair cost is `acres * installCostCentsPerAcre * 0.08` (`tile-drainage.ts:559-568`). With the default
95,000 cents/acre, a 100-acre blowout costs 760,000 cents ($7,600). Blowout probability on a storm
day can reach a large fraction of 1 after the storm multiplier (`tile-drainage.ts:532-555`), so a
single bad storm can trigger it. Capacity loss (85%) is severe until repaired.

## What works

The repair decision is economically real: it is a large cash cost with a large capacity benefit, so
an agent that ignores blowouts loses drainage and trafficability until it pays.

## What is broken or missing

Because the waterway is never restored, the agent pays the repair bill but keeps paying a sediment
penalty; the "full repair" is not actually full. This makes the profit lens asymmetric.

## Verdict

**Not verifiable.** A fixed-seed 365-day economic result cannot be claimed without running the
dispatcher/season, which was not authorized. Source arithmetic proves the cost is consequential, but
does not prove a particular seed's net outcome or that a repair path fully recovers the field.

## Source symbols

`src/farmbench/engine/tile-drainage.ts#tileBlowoutRepairCostCents`,
`src/farmbench/tools/registry/infrastructure.ts#repair_tile`. Evidence class: source-verified; runtime not re-probed.
