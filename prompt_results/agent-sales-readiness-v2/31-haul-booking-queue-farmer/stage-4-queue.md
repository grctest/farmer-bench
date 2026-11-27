# Stage 4 — Queue

**Status: real wait and idle charge; deferred loads are blocked from settlement.**

`elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:545-582`) allocates a receiving day between the existing queue and the offered load, returning `acceptedOfferedBu`, `deferredOfferedBu`, `remainingQueueBu` and `queueWaitHours`. `elevatorQueueCost` (`:149-174`) prices the wait via `queueIdleCostCents` (`:100-108`).

Live consumers:

- `haul_load` computes `unifiedReceivingQueue` (`logistics.ts:989-993`), calls `elevatorQueueCost` (`:991`) and reports `queuedBu`, `queueWaitHours`, `queueIdleCents`, `acceptedBu` and `deferredBu` (`:1164-1168`).
- `sell_spot` computes a delivery queue when enforcement is on (`markets-tool-sell-spot.ts:579-609`), returns `DELIVERY_DEFERRED` if `deferredOfferedBu > 1e-9` (`:594-608`), and posts `queueIdleCostCents` to cash (`:676-706`).
- `settle_elevator` refuses to settle a deferred load with `DELIVERY_DEFERRED` (`logistics.ts:1495-1507`) and later charges `queueCostCents` to cash (`:1801-1821`).
- `rankHaulDestinations` feeds competitor and farm bookings into each buyer's `queuedBu` (`:485-518`), and `elevatorBuyerAlternatives` subtracts `queueIdleCostCents` from net revenue (`elevator.ts:624-638`).

**No finding.** Queue wait changes ranking, can block settlement and reduces cash. Live-caller chain: `elevatorQueueThroughput` (`elevator.ts:545`) → `elevatorQueueCost` (`:149`) → `haul_load` (`logistics.ts:991`) / `sell_spot` (`:589`) / `settle_elevator` (`:1493`), plus ranking (`elevator.ts:624`). Source-verified, not runtime-probed.
