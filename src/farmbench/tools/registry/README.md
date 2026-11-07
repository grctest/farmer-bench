# Domain Tool Definitions

This folder contains ordered tool-definition fragments grouped by agent-facing domain. The parent registry composes these fragments into the canonical tool set, whose schemas and phase availability are shared with dispatch and documentation.

| File                             | Tool domain                                                                                                                                                   |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [apiary.ts](./apiary.ts)         | Colony inspection and apiary management actions.                                                                                                              |
| [bees.ts](./bees.ts)             | Bee care, pollination, and honey-related actions.                                                                                                             |
| [clock.ts](./clock.ts)           | Phase advancement and reflection.                                                                                                                             |
| [compliance.ts](./compliance.ts) | Voluntary synthetic N-plan and annual-application records, MMP applicability/fee status, and regulatory reports. MMP filing/collection remains unimplemented. |
| [documents.ts](./documents.ts)   | Farm document creation, filing, and review.                                                                                                                   |
| [events.ts](./events.ts)         | Event inspection and event-related responses.                                                                                                                 |
| [field-work.ts](./field-work.ts) | Crop operations, stocked fertilizer applications, and paid standard or precision-grid soil-test submissions with sampling-condition warnings.                 |
| [finance.ts](./finance.ts)       | Finance, credit, cooperative equity, and lending.                                                                                                             |
| [inputs.ts](./inputs.ts)         | Input-product orders and inventory.                                                                                                                           |
| [insurance.ts](./insurance.ts)   | Crop and asset insurance actions.                                                                                                                             |
| [labor.ts](./labor.ts)           | Hiring, scheduling, and workforce management.                                                                                                                 |
| [leases.ts](./leases.ts)         | Land lease actions and agreements.                                                                                                                            |
| [livestock.ts](./livestock.ts)   | Herd inspection and livestock management.                                                                                                                     |
| [logistics.ts](./logistics.ts)   | Transport and inventory movement.                                                                                                                             |
| [machinery.ts](./machinery.ts)   | Machinery purchase, operation, repair, and fueling.                                                                                                           |
| [markets.ts](./markets.ts)       | Market information, commodity sales, and contracts.                                                                                                           |
| [memory.ts](./memory.ts)         | Bounded agent-memory reads and updates.                                                                                                                       |
| [manure.ts](./manure.ts)         | Provisional manure application, herd-stock consumption, and retained field records.                                                                           |
| [observe.ts](./observe.ts)       | Farm observations, soil-test reports and IDW surfaces, fertilizer/manure application history, and provisional corn/soybean nitrogen guidance.                 |
| [operations.ts](./operations.ts) | General farm services and non-field operations.                                                                                                               |
| [programs.ts](./programs.ts)     | Farm support program applications and management.                                                                                                             |
| [scheduler.ts](./scheduler.ts)   | Work-order scheduling, inspection, and resumption.                                                                                                            |
| [storage.ts](./storage.ts)       | Grain drying, storage, and inventory handling.                                                                                                                |

These fragments describe the agent interface, not the domain implementation: state transitions are delegated to engine modules. **Plan fit:** M6 and the tool framework in [Plan 17 §6.5](../../../../plans/17-implementation-spec.md); canonical registry requirements are in [Plan 24 §3.5](../../../../plans/24-canonical-spec.md).
