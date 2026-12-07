# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What verified

- Registration/phase of `get_elevator_matrix`, `get_storage_status`, `get_field_status`, `get_inventory`, `get_profit_levers`, `schedule_delivery`, `haul_load`, `settle_elevator`, `sell_spot`, `get_market_standing`, `get_reputation`.
- `get_elevator_matrix` ranks via `rankHaulDestinations` and previews a real ticket (`logistics.ts:840-925`).
- Booking is consumed only after work-order success and lot reservations block double-booking (`logistics.ts:989-1118`).
- `applyDeliveryWindowMisses` has a Night caller (`market-system.ts:439`).

## What did NOT verify

- Whether a seed-42 365-day run is profitable or reaches terminal state.
- Queue/throughput timing against real multi-party bookings.
- Minified fallback schema rows.

## Queries used

```
grep "rankHaulDestinations|scheduleHaulBooking|bookedDeliveryBu|...|advanceWetHoldingClocks" src/farmbench
grep "get_elevator_matrix|get_storage_status|schedule_delivery|haul_load|settle_elevator|sell_spot" src/farmbench/tools/registry
grep "applyDeliveryWindowMisses\(" src/farmbench
```

## Evidence summary

| Class | Count |
|---|---|
| source-verified | stages 1,3-6; P30-01/P30-02 |
| committed-artifact | none |
| runtime-probed | 0 |
| historical | V30-02 (re-derived not reproducible) |
