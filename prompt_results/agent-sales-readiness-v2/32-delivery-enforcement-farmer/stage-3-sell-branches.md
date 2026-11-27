# Stage 3 — Sell branches

**Status: both branches exist and route correctly once enforcement is on.**

`enforceDelivery` is computed at `tools/registry/markets-tool-sell-spot.ts:224-229`. When true:

- Preflight prefers lots already at the elevator or at the chosen destination (`:230-245`).
- `rankHaulDestinations` supplies a ranked buyer (`:246-256`).
- If a named lot is not delivered and the caller did not request scheduling, the tool returns `DELIVERY_REQUIRED` with `lotId`, `quantity`, `destination`, `reason:'spot sale requires the lot to be delivered (haul_load/settle_elevator) or scheduleHaul=true'` (`:286-304`).
- If `scheduleHaul:true` or a `truckId` is present, `scheduleHaulBooking` creates a binding delivery booking and haul work order and returns `DELIVERY_SCHEDULED` (`:305-331`; helper at `logistics.ts:598-752`).
- Queue overflow returns `DELIVERY_DEFERRED` (`:594-608`).
- A missed window is reflected in standing (`:707-750`; see prompt 31 F-01).

When false, none of these gates run: the tool falls through to certification, pricing and `sellSpotLot` (`:333-819`). The result omits the delivery block (`:795-817`).

**No branch-implementation finding.** The defect is the flag computation in stage 2, not the branches. Live-caller chain: `sell_spot` (`:286,305,594`) → `scheduleHaulBooking` (`logistics.ts:598`) / `elevatorQueueCost` (`elevator.ts:149`). Source-verified, not runtime-probed.
