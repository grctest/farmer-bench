# Stage 5 — Queue interaction

The agent expects queue throughput to differentiate a busy buyer from an idle one in both ranking and realized cash. **Ready:** queue idle cost is now part of `netRevenueCents` and is posted to cash at settlement, though only when the arena is seeded.

## What works

- `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:429-466`) is live via `elevatorQueueCost` (`:139-160`) and `elevatorBuyerAlternatives` (`:508-514`); idle cost is 4,500¢/h (`elevator.ts:43`).
- `elevatorBuyerAlternatives` subtracts `queueIdleCents` from net revenue (`elevator.ts:515-523`), so a busier buyer ranks lower when the idle cost exceeds its freight advantage.
- `settle_elevator` posts `queueCostCents` to the ledger (`src/farmbench/tools/registry/logistics.ts:1210-1230`) and returns `DELIVERY_DEFERRED` when backlog defers the load (`:927-939`).

## What is broken or missing for an AI agent

- With no arena, the farm's own bookings are consumed by `haul_load` before settlement (`logistics.ts:615-639`), so a clean single-day booking leaves `queuedBu = 0` and no idle cost is charged (stage 4 of scenario 31).
- The queue key used at ranking is the catalog `channel.id` (`logistics.ts:251-257`) while settlement uses `dest` from `lot.buyerId` or `storageStructureId` (`:855-862,917-925`); they coincide only when the ranked id persists.

## How to fix

1. Persist a receiving backlog and use one canonical key at rank, haul and settlement.
2. Add a seeded test where raising arena `bookedUnits` changes both `queueWaitHours` and the chosen buyer, with a matching cash debit.

## Evidence

Source-verified: `elevator.ts:39-43,139-160,429-466,508-523`; `logistics.ts:615-639,855-862,917-939,1210-1230`. Fixed-seed probe unavailable (F-08). [[lat.md/marketing-channels#Elevator and freight]]
