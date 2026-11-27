# Stage 4 — Competitor occupancy

**Status: competitor slots change both queue and price.**

`createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:159-229`) recomputes `elevatorSlots` each day from the competitor catalog (`:218-223`), with `bookedUnits` from `competitorBookedUnits(firstDefinition)` at `:112-113` and per-day capacity at `:122-129`.

`competitorQueueBuForDay` (`src/farmbench/tools/registry/logistics.ts:282-290`) sums `bookedUnits` for the day. `rankHaulDestinations` converts that backlog into a distance-weighted `occupancyShare` (`:483-488`) and adds it to each buyer's `queuedBu` (`:512-518`). `elevatorBuyerAlternatives` then computes `queueWaitHours` and `queueIdleCostCents` and subtracts the idle cost from `netRevenueCents` (`engine/elevator.ts:624-638`), so occupancy reorders offers. `unifiedReceivingQueue` (`logistics.ts:548-574`) adds farm bookings and NPC bookings into the settlement queue, and `settle_elevator` charges `queueCostCents` to cash (`:1801-1821`). Booking capacity also includes NPC occupancy (`:643,1233`).

**No finding.** Live-caller chain: `createCompetitorSystem` (`competitor-arena.ts:218`) → `state.competitors.elevatorSlots` → `competitorQueueBuForDay` (`logistics.ts:282`) → `rankHaulDestinations` (`:485-518`) → `elevatorBuyerAlternatives` (`elevator.ts:624`). Source-verified, not runtime-probed.
