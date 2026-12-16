# Weather-livestock-sale-logistics farmer - environmental readiness audit

Lens: heavy rain and extreme heat causing missed processor pickups that delay
and discount animal sales. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-pickup-outcome.md](02-pickup-outcome.md) |
| 3 | [03-delays.md](03-delays.md) |
| 4 | [04-discounts.md](04-discounts.md) |
| 5 | [05-sale-execution.md](05-sale-execution.md) |
| 6 | [06-observation.md](06-observation.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Weather really drives missed pickups with a penalty and a three-day reschedule,
and sales settle through the guarded livestock sale path. The herd-status pickup
risk peeks at exact future weather instead of the forecast, and the agent cannot
reschedule or cancel a booked pickup pre-emptively. One High, two Medium, two
Low.

## Key sources

`src/farmbench/engine/livestock-health.ts#processorPickupOutcome`;
`src/farmbench/engine/livestock.ts` (Night pickup settlement lines 660-730);
`src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`;
`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`;
`src/farmbench/tools/registry/foundation.ts` (pickup risk lines 300-355);
`src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`;
`lat.md/livestock.md#Dairy and processing`.
