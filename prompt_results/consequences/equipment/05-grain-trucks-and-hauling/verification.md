# Verification - grain trucks and hauling

## Source-derived checks (performed)

- `equipment.json`: both trucks 25 short tons, 0.35 L/km, 300 L, 80 kph; only
  `grain_truck_25t` is opening (condition 60 / 6,500 h).
- `crop-haul.ts#haulLoadGate`: payload from `payload_tons`, GVW 80,000 lb,
  three axles, spring-frost axle limit from `calibrated-livestock.ts#axleLimitLb`.
- `crop-haul.ts#applyHaulWorkOrder`: deterministic received lot id, no repost,
  conflict-free partial loads, handling fee posting.
- `scheduler/capacity.ts#truckDoubleBookingRefusal` and
  `TRUCK_DOUBLE_BOOKING_CODE`.
- `machinery-system.ts#roadHaulBurnL` uses the catalog `fuel_l_per_km` on
  charged road km and truck loads.
- Elevator: `assertLotSaleable`, `buildSettlementTicket`, `elevatorSettlementTicketId`.

## Positive/negative scenarios (source-derived)

- N: overload -> coded refusal. P: split load -> both halves haul.
- N: double-book -> refusal. P: second truck -> second slot.
- N: caller price on `settle_elevator` -> ignored. P: engine quote settles.
- N: uncontained reportable spill -> violation notice. P: contain then clean ->
  cleanup posts once.

## Replay / year-boundary assertions

- Receipt and ticket ids are deterministic; no duplicate fee/lot under dual
  completion hooks or replay.
- Receivables and buyer standing persist across day 365.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
