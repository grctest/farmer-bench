# Verification — The elevator buyer staff

## Evidence classes

- **source-verified**: re-derived from a direct read of current `src/farmbench` file and symbol (line numbers recorded).
- **committed-artifact / historical**: dated prior reports/golden artifacts; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher call, seed run, `bun test`, or live model provider was executed.

## Symbols read and resolved

- src/farmbench/engine/reputation.ts#COUNTERPARTY; src/farmbench/engine/buyer-standing.ts#buyerStandingKey, getBuyerStanding
- src/farmbench/engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY, ELEVATOR_HANDLING_CENTS_PER_BU, buyerDispositionForMoisture, buildSettlementTicket
- src/farmbench/catalog/data/markets/markets.json#spot_elevator; catalog/data/negotiation/profiles.json#neg-buyer-standard
- src/farmbench/tools/registry/foundation.ts#get_elevator_slots, elevatorSlotReport; tools/registry/logistics.ts#settle_elevator, schedule_delivery
- src/farmbench/engine/competitor-arena.ts#elevatorSlots; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/observe.ts#buildObservation
- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants.ts

## Stale, absent, or contradicted claims

- Stale premise: no named buyer *person* record exists; only the `elevator-staff` reputation key and `buyer_contact_id` (EL-01).
- Prompt claim that `ELEVATOR_OPERATING_HOURS_PER_DAY` itself gates deliveries is source drift: the live gate uses catalog `deliverySlots` (EL-03).
- No runtime probe was run; no economic result claimed.

## Findings register

- EL-01 (Medium) — No named buyer person ID exists in the catalog
- EL-02 (Medium) — NPC slot contention is modelled through one lead competitor only
- EL-03 (Low) — The 10-hour constant feeds queue cost, not the live delivery gate
- EL-04 (Low) — Settlement ticket is a pure receipt; replay protection lives in one tool

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization). Source arithmetic can establish a defect or impossibility, not a dispatcher success. No economic viability is inferred from seed 1 or the scripted reference.
