# Verification - elevator buyer

## Fixed setup
Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Verified from source
- `COUNTERPARTY.elevator`/`elevator-staff` and the `buyerStandingKey` collapse.
- `spot_elevator` channel, `buyer_contact_id`, delivery slots and capacity band.
- `schedule_delivery` hours/capacity gates and `SLOT_FULL` next-day advice.
- `haul_load` booking requirement, queue cost and work-order creation.
- `settle_elevator` pricing from engine truth, moisture/grade/dockage gates, ticket reconciliation,
  replay guard and persisted receipt.
- `get_elevator_slots` report shape (and the farm-booking omission).

## Could not verify
- A successful dispatcher path or a 365-day buyer P&L.
- Whether a named buyer person is intended by design (only its absence was verified).

## Queries used
`rg "TOOL_REGISTRY|TOOL_BY_NAME|duplicate|providerVisibleTools|exportToolSchemas|availableToolsForState"`,
`rg "get_elevator_slots|elevator_slot|ElevatorSlot"`, `rg "handlingFeeCents|handlingCents|ELEVATOR_HANDLING_CENTS_PER_BU"`,
`rg "buyerDispositionForMoisture|elevatorMoistureDisposition"`, `rg "spot_elevator|coop_contract"`.

## Evidence classes
source-verified: all stage claims and findings. committed-artifact: none. runtime-probed: none.
historical: none relied upon.

## Enhancement pass

Re-verified source-first against the current tree with read/grep/glob only (no harness, no
dispatcher probe, no `bun test`, no lat CLI).

- Confirmed: ELE-M1 (`foundation.ts:994-1013` + `competitor-arena.ts:110-150`; the original
  `:965-984` was a stale range), ELE-M2 (`reputation.ts:18-42`; `community.ts:129-148`),
  ELE-L1 (`elevator.ts:519`), ELE-L2 (`logistics.ts:1930-1941`; `crop-haul.ts:105`).
- Invalidated: none. New: none.
- ELE-M1's fix was improved: `farmBookedUnits` is only mirrored for bookings made while the day
  is inside the seven-day arena window, so the report should read `bookedDeliveryBu` (the same
  authority as `schedule_delivery`) rather than the mirrored field alone.
- Grep queries used: `elevatorSlotReport|get_elevator_slots`;
  `ELEVATOR_DAILY_CAPACITY_UNITS`; `receivingCapacityBu|bookedDeliveryBu`;
  `buyerDispositionForMoisture|elevatorMoistureDisposition`;
  `ELEVATOR_HANDLING_CENTS_PER_BU|handlingCents`.
- Direct reads: `tools/registry/foundation.ts:930-1040`,
  `engine/competitor-arena.ts:85-330`, `tools/registry/logistics.ts:120-320,1255-1500,1920-1990`,
  `engine/elevator.ts:385-535,905-1019`, `engine/reputation.ts:1-60`,
  `tools/registry/community.ts:115-160`, `catalog/data/markets/markets.json:25-49`,
  `catalog/data/grain-handling/receiving.json`.
- Evidence classes this pass: source-verified for every disposition; committed-artifact 0;
  runtime-probed 0; historical 0.
