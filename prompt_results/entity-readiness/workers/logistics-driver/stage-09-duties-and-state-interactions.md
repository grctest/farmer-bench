# Stage 9 — Driver duties and interactions with crops, bins, machines and stakeholders

**Gate:** haul work reaches real state — grain moves from bin/field inventory to the buyer, freight and shrink are settled through the sale path, elevator queue wait delays the receivable, and the fuel reserve debit persists; `buildObservation` reports driver skill, CDL/exemption status, hours, fuel, load weight, queue wait and the next enabling tool.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Grain moves to buyer | `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:463-...`) debits `storage`, credits `cash`, mints received lot `L-<order.id>-ELEV` with provenance; single-shot by deterministic id | source-verified |
| Freight/shrink/settlement | `haul_load` posts freight to `marketing`/`cash` (`logistics.ts:1230-1246`); `settle_elevator`/`sell_spot` price graded lot via `settledLotPriceCents` and post queue idle (`logistics.ts:1930-1985`, `markets-tool-sell-spot.ts:826-849`) | source-verified |
| Queue delays receivable | `elevatorQueueThroughput` defers offered bushels (`elevator.ts:571-609`); `DELIVERY_DEFERRED` returned on `sell_spot` (`markets-tool-sell-spot.ts:738-752`); queue idle fee posted | source-verified |
| Fuel debit persists | fuel pre-flight and per-tick burn with reserve floor (`registry-work-order-activation.ts:961-996`, `machinery.ts`), `usableFuelL` persisted on machine | source-verified |
| Observation fields | crew readiness includes role, skill, fatigue, certifications, wage, noShowProb, hoursUsedToday, shiftHours, cdlExemptMiles, activeLoad weight and usableFuelL, queued/blocked hauls (`observe-views.ts:4691-4746`) | source-verified |
| Load weight uses 56 lb/bu | `activeLoad.weightLb = ceil(bushels * DEFAULT_BUSHEL_WEIGHT_LB)` (`observe-views.ts:4636-4638`) → the agent sees the same wrong weight for wheat/soy → **LOG-01** | source-verified |
| CONTRACTOR separation | contractor haul is `recorded_only`; only delivery tools move grain | source-verified |

## Complete trace

- **Public tool/action + schema:** `haul_load`, `schedule_delivery`, `settle_elevator`, `sell_spot`, `get_elevator_matrix`, `get_observation`, `get_inventory`.
- **Registration/availability:** logistics/markets/observe domains; `haul_load` requires a same-day `schedule_delivery` booking.
- **Handler:** `applyHaulWorkOrder`, `buildSettlementTicket`, `sellSpotLot`, `postLedgerEntry`.
- **Engine mutation:** inventory lots (source debited, received lot minted), `elevator.tickets`, `storage`/`cash` ledger, machine fuel, worker seam hours.
- **Scheduler/Night caller:** scheduler completes haul orders into `applyHaulWorkOrder`; Night market/drying passes age lots and queue; `createMarketSystem` stamps grades.
- **Persisted state & invariants:** received-lot id `L-<order.id>-ELEV` is the idempotency key; inventory ledger parity and lot-uniqueness invariants.
- **Observation/alert:** `activeLoad`, `queuedHauls`, `blockedHauls`, `queueWaitHours`, `queueIdleCostCents`, `usableFuelL` and next-action hints.
- **Ledger/NAV settlement:** freight + handling + drying + shrink + queue idle to `marketing`/`cash`; NAV reads inventory and ledger.
- **Exact symbols:** `applyHaulWorkOrder`, `haulReceiptLotId`, `settledLotPriceCents`, `buildSettlementTicket`, `elevatorQueueThroughput`, `buildObservation`, `DEFAULT_BUSHEL_WEIGHT_LB`.
- **Evidence class:** source-verified.

## Assessment

**Pass with caveat.** Grain, freight, shrink, queue and fuel reach persisted state and are observable. LOG-01 propagates the 56 lb/bu error into the agent-facing load weight as well as the gates.
