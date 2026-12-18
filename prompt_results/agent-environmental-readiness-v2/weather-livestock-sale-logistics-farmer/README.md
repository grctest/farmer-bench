# Weather-livestock-sale-logistics farmer - environmental readiness audit

Lens: heavy rain and extreme heat causing missed processor pickups that delay
and discount animal sales. Fixed seed, 365 days, public tools.

Re-audit after remediation. Evidence labels: **source-verified**,
**committed-artifact**, **runtime-probed**, **historical**. This pass is static:
**no runtime probe was run** - no tests, no check chain, no season run.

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

Weather really drives missed processor pickups, with a seeded miss, a 10-20%
payment cut, a three-day reschedule and a processor-reputation hit. But the cut
is never written off the receivable, so NAV keeps the full payment; the product
sale's provider schema omits the required quantity and all pickup-timing
arguments; the pickup risk band reads exact future weather while the forecast
tool omits the climate regime; the herd pickup-history fields are never written;
processor slot capacity is not enforced on the product pickup path; and the
counterfactual for this lens is a herd-health proxy duplicated across twelve
lenses. Two High, eight Medium, seven Low.

Prior findings: 0 fully resolved, 1 partially resolved (oracle pickup risk now
targets the future due day), 8 still present; 8 new.

## Key sources

`src/farmbench/engine/livestock-health.ts#processorPickupOutcome`;
`src/farmbench/engine/livestock.ts#createLivestockSystem` (Night pickup
settlement ~lines 684-783);
`src/farmbench/engine/market-system.ts#settleProcessingItems` and
`#postMarketRealizedLoss`;
`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`;
`src/farmbench/tools/registry/foundation.ts#herdStatus`;
`src/farmbench/tools/registry.ts#mutationToolArgKeys`;
`src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`,
`#processorDeliverySlots`, `#withProcessorSlotBooking`;
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (lens ~line 1081);
`lat.md/weather.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
`lat.md/tool-plumbing.md`.
