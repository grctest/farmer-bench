# Stage 3 - Sell branches

**Question:** do the `sell_spot` `DELIVERY_REQUIRED` and `DEFERRED` branches both exist and route correctly?

**Answer:** both exist in `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (the prompt says `markets.ts`, but this is the registered `sell_spot` handler), and both are correct in shape. They are simply not evaluated in a default opening run because of the private enforcement flag (H32-01).

## What works (source-verified)

- `DELIVERY_REQUIRED` (`markets-tool-sell-spot.ts:342-360`): when `enforceDelivery` is true and the named/selected lot is not already at the elevator or destination, and the caller did not ask to schedule a haul, it returns the code with crop, lot id, quantity, destination and a reason naming `haul_load`/`settle_elevator`/`scheduleHaul`. State is unchanged.
- `DELIVERY_DEFERRED` (`:732-744`): when enforcement is on and the receiving day would defer the load, it returns before any sale with `queuedBu`, `deferredBu` and `queueWaitHours`.
- `scheduleHaulBooking` (`:361-368`, defined at `src/farmbench/tools/registry/logistics.ts:608-796`) runs only on the `scheduleHaul`/`truckId` request, and its own refusals (`PRECONDITION_FAILED`, `OUT_OF_HOURS`, `SLOT_FULL`, `UNKNOWN_MACHINE`) are returned verbatim.
- Caller price marks are rejected before any of this with `INVALID_SALE` / `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:244-258`), and the engine quote is used (`:262-283`).

## What is broken or missing for an agent

### M32-03 - `DELIVERY_REQUIRED` does not carry a structured enabling tool

The rejection data is `{ crop, lotId, quantity, destination, reason }` (`markets-tool-sell-spot.ts:351-358`). It has no `enablingTool` or `nextTool` field, unlike other refusals in the codebase (e.g. `haul_load`'s `SLOT_REQUIRED` at `logistics.ts:1085-1095`, `NOT_AT_ELEVATOR` at `:1516-1540`, `ELEVATOR_REJECTED` at `:1485-1490`). The persona explicitly expects "a rejection naming the enabling logistics tool".

**Fix:** add `enablingTool: 'schedule_delivery'`, `nextTool: 'haul_load'` (and the delivery day/slots) to the `DELIVERY_REQUIRED` data.

### H32-01 consequence - in the default run neither branch is reachable

Because `enforceDelivery` is forced false when the run has no elevator seam (`:288-293`), a fresh standard run never evaluates either branch. The test that covers `DELIVERY_REQUIRED` (`tests/unit/sales-tails-delivery.test.ts:66-105`; `tests/unit/engine/physical-delivery-hauling.test.ts:50-105`) injects `elevator: { tickets: 0 }` first. See [stage-02-flag-source.md](stage-02-flag-source.md).

## Evidence

- Source symbols: `sell_spot`, `scheduleHaulBooking`, `effectiveDeliveryEnforcement`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:134`) -> enforcement gate (`:288-293`) -> `DELIVERY_REQUIRED` (`:342-360`) or booking (`:361-368`) or queue gate (`:732-744`) -> `sellSpotLot` (`:750-779`).
- No dispatcher probe was run.
