# Stage 4 — Choice

The agent is supposed to still be able to route around contention using a documented enabling tool rather than being permanently blocked.

Verdict: **Partially functional** (elevator alternative works; contractor contention is not applied so there is nothing to route around, F109-01).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Elevator refusal is specific | Delivery gates return capacity/queue context from `competitorQueueBuForDay` (`logistics.ts:479-570`). | source-verified |
| Contractor refusal is specific | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` (`contractor-capacity.ts:413-430`). | source-verified |
| Enabling tool | Next week with capacity is reported so the agent can rebook (`contractor-capacity.ts:415-428`). | source-verified |
| NPC contention routing | Because NPC contractor units are not drawn from the pool, the agent never experiences NPC-caused contractor scarcity to route around (F109-01). | source-verified |

## Trace

- Recovery path: rebook the reported `nextAvailableWeek`; elevator alternative is the next day/slot.
- Source symbols: `contractor-capacity.ts#bookContractor`, `logistics.ts#competitorQueueBuForDay`.
- Evidence class: source-verified; runtime not re-probed.
