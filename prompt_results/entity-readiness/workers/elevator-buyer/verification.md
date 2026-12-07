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
