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

## Enhancement pass

Re-read all six report documents, the source prompt (prompts/sales-prompts/31-haul-booking-queue-farmer.md) and the named design docs (lat.md/events-markets.md, lat.md/marketing-channels.md), then re-derived each finding from current source with read/grep only.

### Re-verified against current source

- Receiving capacity: logistics.ts:110, 119-144, 153-191.
- Booking and haul gates: logistics.ts:1038-1071, 1113-1133, 1194-1210, 1310-1342.
- Ranking callers: logistics.ts:1028-1037, markets-tool-sell-spot.ts:307/317.
- Queue wait consumers (grep `queueWaitHours`): elevator.ts:662, logistics.ts:1071/1576, markets-tool-sell-spot.ts:788 - idle-cost/reporting only.
- Miss sweep: market-system.ts:436-439, 889-997.
- Standing delta and all callers: direct-channels.ts:199-205; market-system.ts:921; markets-tool-sell-spot.ts:845; community.ts:768-770.

### Corrections

- H31-3: the finding says the on-time +2 branch has no caller. The co-op delivery path (community.ts:768-770) calls the helper with `daysLate = 0` when no missed-window funds are recorded, so the branch is reachable there (and mirrored to the neighbour at 813-817). The claim remains true for the elevator/spot paths. Severity unchanged (Low).
- stage-7-8-standing-settlement.md updated to add the co-op caller and narrow the claim.

### Added

- None.

### Could not re-verify

- Year-end cash/standing after a real haul cycle. No harness run; runtime not re-probed. Fixed setup for a future probe: seed 42, current ruleset, "standard diversified farm", 365 days.

### Queries used in this pass (grep/read)

- `queueWaitHours`, `queueIdleCostCents|idleCostCents`
- `deliveryWindowStandingDelta\(` across src
- reads of logistics.ts:95-204, 430-549, 1010-1249; elevator.ts:100-209, 540-679; direct-channels.ts:180-215; market-system.ts:420-459, 870-1004

### Evidence-class summary (enhancement pass)

- source-verified: 12 re-checked claims.
- runtime-probed: 0.
