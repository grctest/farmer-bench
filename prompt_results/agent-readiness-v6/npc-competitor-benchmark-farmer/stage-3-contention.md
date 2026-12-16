# Stage 3 - Contention

Goal: booked units genuinely reduce the agent's elevator slots and contractor capacity and move the shared basis.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `competitorQueueBuForDay` readout, elevator matrix, `shareArenaCapacity` in the arena readout | source-verified |
| Reachable | pass | competitors present in the opening catalog | committed-artifact |
| Executed | pass for elevators | `competitorQueueBuForDay` is consumed at `src/farmbench/tools/registry/logistics.ts:471,562,679,1347` (quotes, queue cost, delivery gate) | source-verified |
| Effective | **partial** | `shareArenaCapacity` (`src/farmbench/runner/competitors.ts:223`) is called only from the advanced-systems readout (`advanced-systems.ts:2872`) and validity, never from `bookContractor`/contractor-capacity, so NPC contractor contention is published but not applied | source-verified |
| Observable / recoverable | pass | `contractorSource` is `npc_arena` when competitors exist; rows are copied | source-verified (`competitor-arena.ts:208,239-240`) |
| Settled / durable | pass | arena state persists | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (285); `src/farmbench/runner/competitors.ts#shareArenaCapacity` (223); `src/farmbench/engine/contractor-capacity.ts#bookContractor`.

## Findings

- **NPC-01 (High)** NPC contractor-capacity contention is published but not applied.
