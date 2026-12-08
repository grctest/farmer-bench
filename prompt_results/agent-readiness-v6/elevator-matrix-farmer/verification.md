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

## Enhancement pass

- Re-verified in current source (no runtime probe): P30-01 at `src/farmbench/tools/registry/logistics.ts:847-851`; P30-02 against the `lat.md/` directory listing; prior leads V30-02 (invalidated - `get_elevator_matrix` exists at `logistics.ts:796-930`) and V30-01 (`elevatorSettlementWithReputation` `elevator.ts:1357`).
- NEW-01: caller `moisturePct` handling at `logistics.ts:835-839` and `:882-885`.
- Also spot-checked for this pass: `rankHaulDestinations` (`logistics.ts:442-536`), `destinationRealizedPriceCents` (`elevator.ts:1307-1337`), `buildSettlementTicket` (`elevator.ts:916-1015`), `applyDeliveryWindowMisses` (`market-system.ts:889`, called `:439`), and registrations `haul_load`/`schedule_delivery`/`settle_elevator` (`logistics.ts:939,1262,1370`) plus `sell_spot` (`markets-tool-sell-spot.ts:126`).
- Could not re-verify: seed-42 365-day profitability, queue timing under real multi-party bookings, minified fallback schema rows - runtime not re-probed.
- Queries/reads used: `getElevatorMatrix` (`logistics.ts:796-930`), `rankHaulDestinations` (`:442-536`), `unifiedReceivingQueue` (`:557-583`), `destinationRealizedPriceCents`/`buildSettlementTicket`/`elevatorSettlementWithReputation` (`elevator.ts`), grep for `name: '(schedule_delivery|settle_elevator|haul_load|sell_spot)'` and `applyDeliveryWindowMisses\(`, plus the `lat.md` directory listing.
- Evidence-class summary: source-verified - P30-01, P30-02, NEW-01; historical - V30-02; runtime-probed - 0; committed-artifact - 0.
