# Stage 4 — Competitor occupancy

Design intent: `events-markets#Supply shocks and competitors` expects a rival filling capacity to change queue or price.

**Status: competitor slots change both queue and price. (source-verified)**

`createCompetitorSystem` (`src/farmbench/engine/competitor-arena.ts:159-229`) recomputes `elevatorSlots` daily from the competitor catalog (`:218-223`), wired into facade/dispatcher (`engine/facade.ts:290`, `runner/dispatcher.ts:415`). `competitorQueueBuForDay` (`tools/registry/logistics.ts:282`) sums booked units for the day; `rankHaulDestinations` converts that backlog into a distance-weighted `occupancyShare` (`:483-488`) and adds it to each buyer's `queuedBu` (`:512-518`). `elevatorBuyerAlternatives` then computes wait/idle cost and subtracts it from net revenue (`elevator.ts:624-638`), reordering offers. `unifiedReceivingQueue` (`logistics.ts:548-574`) adds farm + NPC bookings to the settlement queue, and `settle_elevator` charges `queueCostCents` to cash (`:1801-1821`); booking caps include NPC occupancy (`:644,1234`).

**No finding.**

Live chain: `createCompetitorSystem` (`competitor-arena.ts:218`) → `competitorQueueBuForDay` (`logistics.ts:282`) → `rankHaulDestinations` (`:485-518`) → `elevatorBuyerAlternatives` (`elevator.ts:624`).
