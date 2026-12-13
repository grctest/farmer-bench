# Heat and the milk cold chain - agentic readiness audit

Lens: can an AI agent run a 365-day dairy season through the public tool surface
while keeping bulk milk cold through ambient heat - watching heat, tank
temperature and cooling capacity, deciding when to cool and when milk must be
dumped - and does the economics reward that management?

Fresh source-only audit. No runtime probe, dispatcher probe or live model
provider was run (RULES.md), so runtime behavior is **not re-probed**. The
earlier run in this folder was re-read and replaced; every carried finding was
re-checked against the current tree.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Ambient heat, milk status, tank temperature, cooling capacity | `dairy-operations.ts#bulkTankObservation`, `animal-care.ts` `get_dairy_status`, `observe-alerts.ts` dairy alerts |
| [02-tank-warming.md](02-tank-warming.md) | `dairyTankTick`, ambient wiring, temperature rise | `dairy-operations.ts#nextTankTempC`, `livestock-tick.ts:1528-1536` |
| [03-dump-decisions.md](03-dump-decisions.md) | `tankDumpNotice`, forced dumps, removal of saleable milk | `dairy-operations.ts#tankDumpNotice`, `livestock-tick.ts:613-659, 1781` |
| [04-quality.md](04-quality.md) | Quality discounts, dumped/warmed milk scoring | `dairy-operations.ts#milkOutletBlock`, `#milkAndBlock`, `registry-livestock-sales.ts` |
| [05-mitigation.md](05-mitigation.md) | Cooling actions that mutate tank state | `animal-care.ts` `cool_tank` / `service_cooler`, `dairy-operations.ts#coolerForHerdWithTank` |
| [06-settlement.md](06-settlement.md) | Milk sales, revenue, realized dump cost | `registry-livestock-sales.ts`, `labour.ts#resolve_night_emergency` |
| [07-profit.md](07-profit.md) | Is the loop rewarded or cosmetic over a year? | `runner/lifecycle-drivers-environmental.ts` |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, limits | - |

## Verdict

**Partially ready.** The cold-chain loop is live: ambient heat warms a persisted
tank temperature every tick, the dump share is graded and cuts sale revenue,
and paid cooling actions mutate tank state. But the settlement has a
fabricated, double-posted dump loss in the night-emergency path, the graded
dump discount is bypassed by a binary milking gate at sale, partial dumps remove
no held milk, ambient is always the daily maximum, and no action ends an active
cooler-failure event.

Counts: **1 High, 6 Medium, 3 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
