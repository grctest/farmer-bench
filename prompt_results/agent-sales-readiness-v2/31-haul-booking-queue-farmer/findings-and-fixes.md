# Findings and fixes - 31 haul booking queue farmer

Severity-ranked, source-verified findings for the haul booking/queue loop. **No runtime probe was run in this batch**; every finding is a file/symbol chain or a checked-in artifact. See [verification.md](verification.md).

Counts: **0 High, 6 Medium, 4 Low, 0 Critical.**

---

## Medium

### G31-01 - Slot-availability readouts disagree

- **Evidence class:** source-verified (four code paths).
- **Evidence:** `remainingReceivingBu` = `capacity - bookedDeliveryBu` (`src/farmbench/tools/registry/logistics.ts:154-169`), ignoring NPC occupancy and the arena farm reservation. `get_elevator_slots` = `capacity - bookedUnits` (`src/farmbench/tools/registry/foundation.ts:994-1013`), ignoring `farmBookedUnits`. The observation slice = `capacity - booked - farmBooked` (`src/farmbench/engine/observe-views.ts:1508-1521`). The booking gate = `farmBooked + npcBooked + bushels <= capacity` (`logistics.ts:1354-1357`), where `npcBooked` is one shared arena figure (`src/farmbench/engine/competitor-arena.ts:23`, `:121-146`) charged against every buyer's separate band.
- **Why it matters:** an agent can be shown free capacity and then get `SLOT_FULL` (or the reverse), and the four readouts cannot be reconciled. With the shipped competitor shares (35+20+55+10 = 120%) the arena can report the full 5,000 booked, zeroing a 5,000-bu band; the checked-in test `tests/unit/contractmarket-fixes-elevator-slots.test.ts:59-86` expects a 100-bu booking to succeed, so the loaded arena and this arithmetic cannot both be as read - runtime not re-probed.
- **Exact fix:** one function `remainingReceivingBu(state,dest)` that subtracts both farm and NPC bookings, reused by matrix, observation, `get_elevator_slots` and the gate; decide explicitly whether NPC occupancy is per buyer or shared.
- **Positive regression:** the four readouts return the same number for one state and that number is the gate's allowance.
- **Negative regression:** an overbooked day still returns `SLOT_FULL`.

### G31-02 - `ELEVATOR_DAILY_BU_CAP` is a fallback, duplicated, and never read by `haul_load`

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `logistics.ts:111`, `:136-145` use the per-buyer catalog band first (`src/farmbench/catalog/data/grain-handling/receiving.json`, 5,000-8,000) and the constant only for unknown destinations; `competitor-arena.ts:23` holds a second 5,000 copy; `haul_load` checks only a covering booking (`logistics.ts:1078-1096`), never capacity or the receiving phase.
- **Why it matters:** the named constant is not the real limit, and nothing ties the three copies together.
- **Exact fix:** derive all capacity from one table with one named fallback; or re-check capacity at haul against the persisted booking. Add a test that the constants agree.
- **Positive regression:** a booking at the band limit is accepted and one bushel more is refused.
- **Negative regression:** a haul without a booking is still `SLOT_REQUIRED`.

### G31-03 - Queue wait never becomes a charge; haul ignores the congestion it reports

- **Evidence class:** source-verified (arithmetic plus live-caller chain).
- **Evidence:** `elevatorQueueThroughput` returns a positive wait only when `queuedBu > 500 × 10` (`src/farmbench/engine/elevator.ts:579-616`); then `acceptedOfferedBu = 0`, so `deferredOfferedBu > 0`. `settle_elevator` (`logistics.ts:1618-1632`) and `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:732-744`) refuse before posting the idle cost (`logistics.ts:1946-1966`; sell-spot `:820-838`); `haul_load` reports it but does not refuse (`logistics.ts:1286-1290`).
- **Why it matters:** the `queue_idle` line and queue ledger post are unreachable, the wait never reaches state or a notice, and a haul can deliver into a queue that blocks settlement that day.
- **Exact fix:** either charge the idle cost for waiting hours even when deferred and make `haul_load` refuse or price consistently, or delete the idle cost line/post/matrix display and keep only the deferral.
- **Positive regression:** the same state yields the same queue cost at haul, settle and matrix.
- **Negative regression:** a deferred load does not settle grain.

### G31-04 - Miss marker is written then cleared in the same Night pass

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `missFunds[key] += bushels` (`src/farmbench/engine/market-system.ts:1070-1078`), then `settledFunds[key] -= bushels` on a copy (`:1087-1097`), leaving the persisted marker unchanged. Sale-time readers: `deliveryMissPenaltyCents` (`:1011-1019`), `settle_elevator` (`logistics.ts:1595-1596`, `:2020-2027`), `directDeliveryOutcome` (`src/farmbench/engine/direct-channels.ts:167-196`), co-op patronage (`src/farmbench/tools/registry/community.ts:658-670`, `:783-790`).
- **Why it matters:** late-delivery detection and per-unit penalty code are dead; the co-op path can award the on-time bonus after a miss. Only the standing drop and the Night cash post survive.
- **Exact fix:** pick one model - Night charges cash and leaves the marker zero (delete the sale-time reads), or Night records the marker and the sale settles it. Never write and clear in one pass.
- **Positive regression:** a missed window produces exactly one cash penalty and a marker that a later sale consumes once.
- **Negative regression:** a second Night on the same state does not charge again.

### G31-05 - Standing is split across keys and scores

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** miss key `rankedBuyerId ?? productId ?? 'elevator'` (`market-system.ts:1049`, `:1073`); settlement key = destination (`logistics.ts:1553`, `:1945`); final quote key = `COUNTERPARTY.elevator` (`src/farmbench/engine/markets.ts:852-875`, `:1013-1025`; `src/farmbench/engine/buyer-standing.ts:33-37`); basis uses raw delivery standing (`logistics.ts:362-391`), price uses the blended score (`buyer-standing.ts:104-155`), then a second terms multiplier (`logistics.ts:1808-1811`).
- **Why it matters:** a miss at `spot_elevator` does not move the `elevator` standing that prices the next sale or the negotiation contact, and the same sale prices three different standings. Also feeds G31-03/F30-02 in the sibling audit.
- **Exact fix:** one standing key per buyer for miss, ranking, quote, block, record and negotiation; one score (raw or blended); one multiplier.
- **Positive regression:** one miss changes exactly the standing the next quote for that buyer reads.
- **Negative regression:** blacklisted buyers are still refused before pricing.

### G31-06 - Truck payload gate uses 56 lb/bu for every crop

- **Evidence class:** source-verified (live-caller chain plus constants).
- **Evidence:** `haulLoadGate` converts payload with `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`src/farmbench/engine/crop-haul.ts:412-423`; `src/farmbench/engine/elevator.ts:39-40`), and every `truckCapacityBu`/`truckLoadsForBushels` caller uses the default (`logistics.ts:479`, `:1097`, `:1282`; `src/farmbench/tools/registry-work-order-activation.ts:588`; `src/farmbench/engine/machinery-system.ts:829`; `src/farmbench/tools/registry/storage.ts:1968`). Soybean/wheat test at 60 lb/bu; the GVW/axle checks compare grain weight only, without tare (`crop-haul.ts:423-453`).
- **Why it matters:** a load legal at 56 is overloaded at 60 (892 bu = 53,570 lb > 50,000 lb payload), and spring axle limits are understated.
- **Exact fix:** pass the lot/crop bushel weight into the capacity helpers and `haulLoadGate`; include tare in GVW/axle or document grain-only limits.
- **Positive regression:** a 60 lb/bu lot is limited to 833 bu and a 56 lb/bu lot to 892.
- **Negative regression:** a grossly overloaded load still returns `PAYLOAD_EXCEEDED`.

---

## Low

### G31-07 - `sell_spot` missed-window branch is dead

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `dueDay`/`dueYearIndex` are set to the current clock immediately before `deliveryWindowMissed(dueDay, dueYearIndex, clock.day, clock.yearIndex)` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:852-867`), so it is always false and the standing branch (`:875-901`) never runs.
- **Why it matters:** the per-sale late penalty is unreachable; only the Night pass prices misses.
- **Exact fix:** read the booking's due day or the persisted miss marker, or delete the branch.
- **Positive regression:** selling against a past-due booking lowers standing once.
- **Negative regression:** an on-time sale leaves standing unchanged.

### G31-08 - Partial haul completion removes an unconsumed booking

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `haul_load` reduces the booking by hauled bushels (`logistics.ts:1155-1176`); completion removes the first destination row within `1e-6` of the hauled bushels (`src/farmbench/engine/crop-haul.ts:675-705`).
- **Why it matters:** a 200-bu booking with a 100-bu haul loses its remaining 100 bu reservation, avoiding the miss penalty.
- **Exact fix:** persist the consumed booking id on the work order and remove exactly it.
- **Positive regression:** a partial haul leaves the remainder booked.
- **Negative regression:** a full haul still clears its booking.

### G31-09 - On-time standing bonus is unreachable on the elevator path

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `deliveryWindowStandingDelta(0) = +2` (`src/farmbench/engine/direct-channels.ts:199-205`), but the elevator caller only passes `daysLate` from a missed window (`src/farmbench/engine/market-system.ts:1050-1058`). No on-time elevator delivery moves standing.
- **Why it matters:** the incentive side of the published delta is cosmetic on this path.
- **Exact fix:** credit on-time deliveries at haul completion or settlement, or document that only misses move standing.
- **Positive regression:** an on-time delivery raises the named standing by 2.
- **Negative regression:** a miss still lowers it.

### G31-10 - No 365-day evidence for the slot/queue/miss loop

- **Evidence class:** source-verified (checked-in artifact plus script source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` is 365 days at seed 1 but asserts no slot cap, queue deferral or miss standing; the scripted crop sale is `sell_spot` with `scheduleHaul: true` (`src/farmbench/runner/scripted.ts:829-834`), and no mechanic scenario covers haul booking. Unit coverage is single-call (`tests/unit/contractmarket-fixes-elevator-slots.test.ts`, `tests/unit/sales-tails-delivery.test.ts`).
- **Why it matters:** the prompt's full-season claim has no regression protecting it.
- **Exact fix:** add a scripted book -> haul -> settle -> miss sequence to the reference year with a persisted artifact.
- **Positive regression:** the artifact records one booking, one haul, one settlement and one miss with their cash/standing deltas.
- **Negative regression:** existing reference scenarios stay unchanged.
