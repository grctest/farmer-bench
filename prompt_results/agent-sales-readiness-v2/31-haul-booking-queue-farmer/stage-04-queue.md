# Stage 4 - Queue

**Question:** does `elevatorQueueThroughput` produce a real wait that delays settlement?

**Answer:** it produces a wait only in the case that is rejected as deferred, so no accepted settlement ever pays a wait cost. Congestion can block a settlement for a day, but it is not priced.

## What works (source-verified)

- `elevatorQueueThroughput` (`src/farmbench/engine/elevator.ts:579-616`) allocates one receiving day: capacity = unloading rate × operating hours (500 bu/h × 10 h = 5,000 bu), processes the existing queue first, accepts what is left for the offered load, and reports `queueWaitHours` from the *remaining* queue.
- `elevatorQueueCost` (`elevator.ts:170-195`) turns that into an idle cost via `queueIdleCostCents` (`:118-129`, 4,500 c/h).
- `unifiedReceivingQueue` (`src/farmbench/tools/registry/logistics.ts:558-584`) feeds it the farm bookings, NPC arena bookings and the current load.
- `settle_elevator` refuses the day with `DELIVERY_DEFERRED` when `deferredOfferedBu > 0` (`logistics.ts:1618-1632`); `sell_spot` does the same (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:732-744`). `haul_load` reports `acceptedBu`/`deferredBu` but does not refuse (`logistics.ts:1286-1290`). The matrix shows the wait and idle cost (`:876-889`).

## What is broken or missing for an agent

### G31-03 - The wait can never be charged, and haul ignores the congestion it reports

`elevatorQueueThroughput` returns a positive wait only when `queuedBu > 5,000`. In exactly that case `processedQueueBu = 5,000` and `acceptedOfferedBu = 0`, so `deferredOfferedBu = offeredBu > 0`. Every caller that could post the idle cost refuses first:

- `settle_elevator`: `DELIVERY_DEFERRED` before the queue ledger post (`logistics.ts:1618-1632`; post at `:1946-1966`).
- `sell_spot`: same (`markets-tool-sell-spot.ts:732-744` vs post at `:820-838`).
- `haul_load`: does not refuse, but never posts the idle cost either - it only prints it.

So `queue_idle` on the ticket and the queue ledger entries are unreachable, and the wait never reaches state or a notice. The only real queue effect is the deferred-day refusal. `haul_load` can also complete a load the elevator cannot receive that day, because it ignores the deferred figure it just computed.

**Fix:** decide the intent. If waiting costs money, post the idle cost for the waiting hours even when the load is deferred (and let `haul_load` refuse or price it consistently). If congestion is meant to be a free delay, remove the idle cost line, the ledger post and the matrix display, and make `haul_load` refuse on deferred like the other two. Add a test that the same state yields the same queue cost at haul, settle and matrix.

## Evidence

- Source symbols: `elevatorQueueThroughput`, `elevatorQueueCost`, `queueIdleCostCents`, `unifiedQueueIdleCostCents`.
- Live-caller chain: `settle_elevator` (`logistics.ts:1411`) -> `unifiedReceivingQueue` (`:1609`) -> `elevatorQueueCost` (`elevator.ts:170`) -> deferred gate (`logistics.ts:1618`).
- No dispatcher probe was run.
