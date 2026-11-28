# Stage 3 — Sell branches

Design intent: `marketing-channels#Elevator and freight` requires a delivery-required sale to refuse settlement until a booking and haul exist.

**Status: both branches exist and route correctly once enforcement is on. (source-verified)**

`enforceDelivery` is computed at `tools/registry/markets-tool-sell-spot.ts:224-229`. When true:

- Preflight prefers lots already at the elevator or at the chosen destination (`:230-245`).
- `rankHaulDestinations` supplies a ranked buyer (`:246-256`).
- An undelivered named lot without a scheduling request returns `DELIVERY_REQUIRED` with `lotId`, `quantity`, `destination` and a reason naming `haul_load`/`settle_elevator` or `scheduleHaul=true` (`:286-304`).
- `scheduleHaul:true` or a `truckId` invokes `scheduleHaulBooking` (`:305-331`; helper `logistics.ts:598-752`) and returns `DELIVERY_SCHEDULED`.
- Queue overflow returns `DELIVERY_DEFERRED` (`:594-608`); a missed window affects standing (`:707-750`, see prompt 31 F-01).

When false, none of these gates run and the tool falls through to certification, pricing and `sellSpotLot` (`:333-819`).

**No branch-implementation finding.** The defect is the flag computation (stage 2), not the branches.

Live chain: `sell_spot` (`:286,305,594`) → `scheduleHaulBooking` (`logistics.ts:598`) / `elevatorQueueCost` (`elevator.ts:149`).
