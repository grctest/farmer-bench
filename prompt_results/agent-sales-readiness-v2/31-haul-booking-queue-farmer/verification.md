# Verification - 31

## Fixed evidence setup

- Seed: 42. Ruleset: current. Scenario: "standard diversified farm". Horizon: 365 days.
- No harness run. Runtime behaviour **not re-probed**.

## Verified (source-verified)

- `receivingCapacityBu` and `remainingReceivingBu` expose per-buyer slots (logistics.ts:135-191).
- `schedule_delivery` rejects overbooking with `SLOT_FULL` and a next available day (1313-1342).
- `haul_load` requires a covering same-day booking (`SLOT_REQUIRED`, 1044-1056), consumes it (1113-1133) and charges freight (1057-1066, 1194-1210).
- `rankHaulDestinations` has four live callers and changes the destination (442, 1028-1037, markets-tool-sell-spot.ts:307/317).
- `elevatorQueueThroughput` is computed at haul/settle but only feeds idle cost (elevator.ts:577, logistics.ts:1070-1071, 1575-1576).
- `applyDeliveryWindowMisses` is called on the Night phase (market-system.ts:439) and docks standing + 8c/bu (889-949).
- `deliveryWindowStandingDelta` and persisted standing feed the quote multiplier (direct-channels.ts:199-205, market-system.ts:993, 1340-1341).

## Not verified

- Year-end cash/standing after a real haul cycle.
- Whether the queue should be temporal; the code today is cost-only.

## Queries used

- `schedule_delivery|haul_load|rankHaulDestinations|ELEVATOR_DAILY_BU_CAP|scheduleHaulBooking|bookedDeliveryBu|effectiveDeliveryEnforcement` in logistics.ts
- `deliveryEnforcement|applyDeliveryWindowMisses|elevatorQueueThroughput` across src
- `deliveryWindowStandingDelta|StandingDelta` in direct-channels.ts
- `counterpartyStanding` across tools

## Evidence-class summary

- source-verified: 12.
- committed-artifact: 0.
- runtime-probed: 0.

## Verdict

Overall **Partially functional**. Technical: booking/haul/miss chain works. Economic: queue wait is cost-only; cap premise stale.
