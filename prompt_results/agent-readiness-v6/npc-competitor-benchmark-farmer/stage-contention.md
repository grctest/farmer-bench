# Stage 3 — Contention

The agent's available contractor hours and elevator queue are supposed to visibly shrink when NPC units are booked.

Verdict: **Partially functional** (F109-01: contractor contention is published but not applied).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Elevator contention applied | Delivery gates read `competitorQueueBuForDay` (`src/farmbench/tools/registry/logistics.ts:289,479,570,685,1311,1321`). | source-verified |
| Elevator observable | Arena summary and queue exposed (`advanced-systems.ts:2462-2484`; `observe-views.ts:1423`). | source-verified |
| Contractor share computed | `shareArenaCapacity` sums NPC `contractorCapacityPct` and returns `farmContractorSharePct` (`src/farmbench/runner/competitors.ts:226-260`). | source-verified |
| Contractor share published | Status tool computes it and shows `contractorSharePct` when `summary.contractorSource === 'npc_arena'` (`advanced-systems.ts:2457-2466`). | source-verified |
| **Not applied** | `bookContractor` draws down only agent `bookedCrewDays` from the seeded pool; it never receives or subtracts `npcContractorCapacityPct`/`farmContractorSharePct` (`src/farmbench/engine/contractor-capacity.ts:354-431, 440-453`). | source-verified |

## Trace

- Tool/action: elevator delivery; `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:193`).
- Engine mutation: contractor bookings; no NPC drawdown.
- Persisted: `state.contractorCapacityPct` (farm-side) exists (`state/types.ts:446`), but NPC pool is not persisted into bookings.
- Observation: `npcContractorCapacityPct` displayed (`observe-views.ts:3982`).
- Source symbols: `runner/competitors.ts#shareArenaCapacity`, `contractor-capacity.ts#bookContractor`.
- Evidence class: source-verified.
