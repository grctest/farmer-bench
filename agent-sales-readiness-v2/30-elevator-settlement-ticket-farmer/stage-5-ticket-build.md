# Stage 5 — Ticket build

`buildSettlementTicket` is built from the real hauled lot and its computed dockages, and the published `elevatorSettlementCents` now agrees numerically by delegating to the same builder. The remaining defect is that the published helper still has no production caller, so an agent recomputing with it is using a parallel entry point rather than the live one.

## What works

- `buildSettlementTicket` (`engine/elevator.ts:753`) is called at `tools/registry/logistics.ts:463` (haul path) and through `elevatorSettlementWithReputation` (`:1245-1248`) on settlement; it receives `quantityBu`, raw `priceCentsPerBu`, shrink, drying, grade haircut, cracked/mixing/inspection dockage and queue cost (`:1234-1244`). [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- `elevatorSettlementCents` (`elevator.ts:264-271`) now delegates to `buildSettlementTicket(input).netCents` when passed a `SettlementTicketInput`, so an independent recomputation matches the posted amount.
- The ticket's `netCents` is returned as `settlementCents` (`logistics.ts:1249`) and the result reports grade, dockages, moisture spread and price (`:1305-1324`).
- The lot is the real one: `lotId` is taken from `lotId`/`lot_id`/`ticketId` args and resolved against `state.inventory` (`:810-829`), with lien and `storageStructureId:'elevator'` checks (`:830-851`).

## What is broken or missing for an AI agent

- `elevatorSettlementCents` still has no production caller in `src/` (definition only at `elevator.ts:264`); it is reachable via public barrels and tests, so the "one live calculator" guarantee rests on delegation rather than a shared call site. (F-01)
- The ticket is built *after* cash has been posted (`logistics.ts:1169-1249`); an agent cannot preview `netCents` before invoking the mutating tool. (F-04)
- `gradeHaircutCents` is computed from the difference between raw gross and paid price, so any non-grade adjustment (malting, reputation) also lands in that line unless separated. (F-02)

## How to fix

1. Call `elevatorSettlementCents` from `settle_elevator` for the posted `settlementCents`, or delete it so there is one published calculator.
2. Add a read-only `get_elevator_ticket` tool that builds the same ticket without posting, exposed with `enablingTool:'settle_elevator'`.
3. Split grade haircut from the other price adjustments in the ticket input.

## Evidence

`elevator.ts:264-271,753`; `logistics.ts:463,810-851,1169-1249,1305-1324`. Probe unavailable (EIO).
