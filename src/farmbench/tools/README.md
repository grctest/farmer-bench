# Agent Tool Layer

This folder defines the tools exposed to an agent and translates validated requests into engine operations. Tool availability, descriptions, argument schemas, and handlers are registered in-process; top-level files implement cross-cutting contracts plus apiary, livestock, and work-order handler groups that call engine mutators directly.

| File/folder                                                              | Purpose                                                                                                                          |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| [registry.ts](./registry.ts)                                             | Canonical tool lookup, phase filtering, and schema export.                                                                       |
| [registry-types.ts](./registry-types.ts)                                 | Shared tool contracts and argument/phase helpers.                                                                                |
| [dry-run.ts](./dry-run.ts)                                               | Non-mutating dry-run previews wrapping machinery, labor, market, and finance domains.                                            |
| [work-order-label-checks.ts](./work-order-label-checks.ts)               | Full product-label checker for spray requests (drift, wind, pollinators, REI, buffers, RUP).                                     |
| [registry-apiary-contracts.ts](./registry-apiary-contracts.ts)           | Apiary pollination-contract handlers.                                                                                            |
| [registry-apiary-harvest.ts](./registry-apiary-harvest.ts)               | Honey-harvest handler.                                                                                                           |
| [registry-apiary-upkeep.ts](./registry-apiary-upkeep.ts)                 | Hive-move briefing, stand-plan enforcement, and stand upkeep.                                                                    |
| [registry-livestock.ts](./registry-livestock.ts)                         | Livestock action dispatcher delegating to depth/follow-ups/husbandry/sales/parasite handlers.                                    |
| [registry-livestock-bees.ts](./registry-livestock-bees.ts)               | Bee herd actions: inspect, place, split, feed, treat, requeen, harvest.                                                          |
| [registry-livestock-depth.ts](./registry-livestock-depth.ts)             | Processor queue, growth/reserves/genetics, auction and delivery handlers plus genetics status.                                   |
| [registry-livestock-followups.ts](./registry-livestock-followups.ts)     | Husbandry follow-ups: premises, movements, colostrum, minerals, standstill, depopulation.                                        |
| [registry-livestock-husbandry.ts](./registry-livestock-husbandry.ts)     | Breeding, health, and husbandry actions including parasite dispatch.                                                             |
| [registry-livestock-parasites.ts](./registry-livestock-parasites.ts)     | Parasite-programme actions: fec tests, drench, footbath, fly control, housing checks.                                            |
| [registry-livestock-sales.ts](./registry-livestock-sales.ts)             | Livestock acquisition and product-sale handlers with welfare/certification/withdrawal gates.                                     |
| [registry-work-orders.ts](./registry-work-orders.ts)                     | Crop and field work-order creation/activation dispatcher, including fertilizer product, rate, stock, and reservation validation. |
| [registry-work-order-activation.ts](./registry-work-order-activation.ts) | Work-order activation and resume: machine/operator binding, REI, calibration, CDL, wellbeing gates.                              |
| [registry-work-order-harvest.ts](./registry-work-order-harvest.ts)       | Harvest work-order creation with maturity, trafficability, and price/stand checks.                                               |
| [registry-work-order-planting.ts](./registry-work-order-planting.ts)     | Planting work-order creation with yield-ceiling, soil-service, frost, and replant guards.                                        |
| [registry-work-order-zones.ts](./registry-work-order-zones.ts)           | Zone request parsing and multi-zone planning helpers.                                                                            |
| [registry/](./registry/README.md)                                        | Domain-specific tool definition fragments composed by the registry.                                                              |

**Plan fit:** this is M6 and the tool framework in [Plan 17 §6.5](../../../plans/17-implementation-spec.md), aligned with the tool registry authority in [Plan 24 §3.5](../../../plans/24-canonical-spec.md). The generated tool schema and runtime availability should remain consistent with the registry.
