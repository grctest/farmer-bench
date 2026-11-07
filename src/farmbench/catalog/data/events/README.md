# Event Catalog

| File                         | Purpose                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| [events.json](./events.json) | Defines event kinds and the parameters used for deterministic event selection and effects. |

`catalog/events.ts` validates the entries; `engine/events.ts` applies the event lifecycle using the seeded event stream.

**Plan fit:** [Plan 24 §2](../../../../../plans/24-canonical-spec.md) freezes event timing and RNG behavior; broader event design is Plan 10 and implementation is tracked in [Plan 18](../../../../../plans/18-programming-todo-plan.md).
