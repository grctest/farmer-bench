# Heat-milk cold-chain farmer - environmental readiness audit

Lens: ambient heat warming bulk tanks, forcing milk dumps and cutting saleable
milk and quality. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-tank-warming.md](02-tank-warming.md) |
| 3 | [03-dump-decisions.md](03-dump-decisions.md) |
| 4 | [04-quality.md](04-quality.md) |
| 5 | [05-mitigation.md](05-mitigation.md) |
| 6 | [06-settlement.md](06-settlement.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Ambient heat really reaches the tank tick, the cooler capacity is a paid
mitigation, and warm milk is dumped and priced. The dump loss is settled on
several legs that can multiply, and no action can end an active cooler-failure
event. One High, two Medium, two Low.

## Key sources

`src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#nextTankTempC`,
`#tankDumpNotice`, `#tankDumpShare`, `#milkSpoilageShare`,
`#headWeightedTankTempC`, `#serviceCooler`, `#coolerForHerd`;
`src/farmbench/engine/livestock-tick.ts` (lines 1544-1554, 620-660);
`src/farmbench/engine/livestock.ts` (cooler_failure event read);
`src/farmbench/engine/labour-management.ts#resolveNightEmergency`;
`lat.md/livestock.md#Dairy and processing`.
