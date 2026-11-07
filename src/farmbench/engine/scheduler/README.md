# Work Scheduler

| File                               | Implemented feature                                                                            |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| [capacity.ts](./capacity.ts)       | Estimates phase capacity from daylight, field geometry, crews, and machinery.                  |
| [index.ts](./index.ts)             | Coordinates due work, capacity reservations, and execution updates.                            |
| [work-orders.ts](./work-orders.ts) | Defines work-order data and its planning, progress, pause, completion, and cancellation rules. |

The scheduler connects agent-submitted work with physical resource limits and deterministic tick execution. It does not itself implement every planned queue policy or all role/certification matching.

**Plan fit:** M4 in [Plan 18](../../../../plans/18-programming-todo-plan.md), scheduler contracts in [Plan 17 §§4.3–4.5](../../../../plans/17-implementation-spec.md), and tick timing in [Plan 24 §2.2](../../../../plans/24-canonical-spec.md). Plan 18 records complete acceptance for core work-order transitions and canonical system ordering, with other queue behaviors still tracked separately.
