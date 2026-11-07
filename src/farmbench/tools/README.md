# Agent Tool Layer

This folder defines the tools exposed to an agent and translates validated requests into engine operations. Tool availability, descriptions, argument schemas, and handlers are registered in-process; this layer does not implement domain state transitions itself.

| File/folder                                                    | Purpose                                                                                                    |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [registry.ts](./registry.ts)                                   | Canonical tool lookup, phase filtering, and schema export.                                                 |
| [registry-types.ts](./registry-types.ts)                       | Shared tool contracts and argument/phase helpers.                                                          |
| [registry-apiary-contracts.ts](./registry-apiary-contracts.ts) | Apiary pollination-contract handlers.                                                                      |
| [registry-apiary-harvest.ts](./registry-apiary-harvest.ts)     | Honey-harvest handler.                                                                                     |
| [registry-livestock.ts](./registry-livestock.ts)               | Livestock action handlers.                                                                                 |
| [registry-work-orders.ts](./registry-work-orders.ts)           | Crop and field work-order handlers, including fertilizer product, rate, stock, and reservation validation. |
| [registry/](./registry/README.md)                              | Domain-specific tool definition fragments composed by the registry.                                        |

**Plan fit:** this is M6 and the tool framework in [Plan 17 §6.5](../../../plans/17-implementation-spec.md), aligned with the tool registry authority in [Plan 24 §3.5](../../../plans/24-canonical-spec.md). The generated tool schema and runtime availability should remain consistent with the registry.
