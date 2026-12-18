# Stage 7 - Evidence

Question: compare cash, receivables and standing across the two runs to prove the seam changes outcomes.

**Verdict: THE SEAM CHANGES CASH AND STANDING WHEN ENFORCED; IN THE DEFAULT RUN IT CHANGES NOTHING.** Receivables are not part of this slice.

## What works

- **runtime-probed** Direct (default) sale of 10 bu corn: cash **+4,589c** (gross 4,600 less 11c friction), no freight, no handling, no booking.
- **runtime-probed** Delivered chain: booking `DELIVERY-1`, haul freight **-777c** at `haul_load`, received lot `L-WO-001-ELEV`, then `settle_elevator` **+4,690c** net. Delivered net = 3,913c versus 4,589c direct for the same 10 bu on seed 1 (the delivered grain sold at the ranked `coop_contract` buyer; the direct sale priced against the elevator fallback destination, so the comparison is an observed outcome, not an isolated freight delta).
- **runtime-probed** Missed window: a 100 bu booking due day 1, processed at day 3 night, posted **-800c** (8c/bu), removed the booking, emitted `DELIVERY_WINDOW_MISSED` with `enablingTool: 'manage_markets'`, and moved `counterpartyStanding.spot_elevator` **70 -> 63** (delta -7 for 2 days late).
- **source-verified** The miss pass is live in the standard tick: `createMarketSystem` calls `applyDeliveryWindowMisses` every night (`src/farmbench/engine/market-system.ts:549-553`, `:1023-1117`). The penalty is `DELIVERY_MISS_PENALTY_CENTS_PER_BU` = 8 (`:994`), and standing is `deliveryWindowStandingDelta(daysLate)` = `-min(15, 5 + ceil(daysLate))` (`src/farmbench/engine/direct-channels.ts:193-200`).
- **source-verified** Standing feeds price: `getBuyerStanding` blends reputation with delivery standing (`src/farmbench/engine/buyer-standing.ts:153-214`), and a completed sale raises reputation through `recordBuyerSale` -> `recordSaleReputation` (+1, or +2 at >= 50,000c revenue, `src/farmbench/engine/reputation.ts:251-259`).
- **source-verified** NAV is affected through the lot-to-cash conversion (inventory down, cash up) and the realized loss account, not through a cosmetic counter.

## What is broken or missing

- **runtime-probed** `get_elevator_matrix` reports `remainingBu: 5000` for `spot_elevator` on day 1, while `schedule_delivery {dest:'spot_elevator', bushels:10}` returns `SLOT_FULL {booked:5000, npcBookedBu:5000, capacityBu:5000, nextAvailableDay:8}`. `remainingReceivingBu` counts only the farm's own bookings (`src/farmbench/tools/registry/logistics.ts:151-166`), not the NPC arena occupancy that the booking gate does count (`:676-693`). The pre-sale matrix can therefore advertise capacity that is not bookable.
- **source-verified/runtime-probed** The `delivery_miss:<buyer>` funds key read by `getBuyerStanding` (`buyer-standing.ts:179-186`), `direct-channels.ts:171` and priced by `deliveryMissPenaltyCents` (`market-system.ts:1009-1016`) is never written by production code (repo-wide grep: only tests). The probe shows the reader works when funds are staged (800c for 100 bu) but the night pass charges cash directly and moves `counterpartyStanding`, so `deliveryMissPenaltyCents` has no production caller and the sale-side penalty is always 0.
- **source-verified** The late-window branch in `sell_spot` compares today's clock with itself (`dueDay = state.clock.day`, then `deliveryWindowMissed(dueDay, dueYearIndex, state.clock.day, state.clock.yearIndex)`, `markets-tool-sell-spot.ts:857-880`), so `deliveryWindowMissed` is always false, `daysLate` always 0, and the standing write at `:882-902` is unreachable.
- **source-verified** Receivables: spot/elevator sales settle `'cash'` (`src/farmbench/engine/markets.ts:942`); the only receivable paths are forward/deferred contracts, which this persona does not use.

## Docs anchors

`lat.md/events-markets.md:23` (8c/bu missed-window penalty and one standing dock), `lat.md/marketing-channels.md:31` (standing deltas +2 on time, -2 late, -8 unfulfilled; elevator -min(15, 5+ceil(daysLate))), `lat.md/finance.md:63` (NAV and the bankruptcy gate read the same ledger).

## Probe summary

```
default sell_spot 10bu:        cash +4589   (no freight, no booking)
book+haul+settle 10bu:         cash -777 +4690 = +3913 net
missed 100bu booking:          cash -800, standing spot_elevator 70 -> 63
matrix spot_elevator day 1:    remainingBu 5000
schedule_delivery spot day 1:  SLOT_FULL (npcBooked 5000 / capacity 5000)
deliveryMissPenaltyCents:      0 with no funds; 800 with staged 100bu funds (no writer)
```

## Fix

Include `competitorQueueBuForDay` in `remainingReceivingBu` (and the matrix), either write the `delivery_miss:` funds key from `applyDeliveryWindowMisses` or delete the dead read/penalty path, and derive `sell_spot`'s due date from the consumed booking instead of the current clock.
