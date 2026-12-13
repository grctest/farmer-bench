# Stage 6 - Missed windows

**Question:** does `applyDeliveryWindowMisses` fire on an expired booking and change standing?

**Answer:** yes on the Night path. The cash penalty and standing drop are real; the bushel marker that downstream sale code reads is written and cleared in the same pass, so those reads never see it.

## What works (source-verified)

- `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:1026-1134`) is called every Night (`:552-555`). It selects `delivery` items whose due day is strictly past (`deliveryWindowMissed`, `src/farmbench/engine/elevator.ts:142-153`), computes `daysLate` (`:155-167`), lowers the buyer's delivery standing with `deliveryWindowStandingDelta` (`src/farmbench/engine/direct-channels.ts:199-205`), and emits a `DELIVERY_WINDOW_MISSED` notice.
- It posts the 8 c/bu penalty to cash through `postMarketRealizedLoss` (`market-system.ts:1003-1019`, `:1079-1085`), removes the booking (`:1119`) and persists `counterpartyStanding` (`:1125-1132`).
- Enforcement is escalate-only: `deliveryEnforcementEnabled` cannot be turned off by a caller (`market-system.ts:273-304`), and `effectiveDeliveryEnforcement` only accepts `true` (`logistics.ts:277-287`).
- The standing and cash effects are observable: `get_market_standing` returns `counterpartyStanding` (`src/farmbench/tools/registry/market-channels.ts:440-462`), and observation publishes buyer terms from `getBuyerStanding` (`src/farmbench/engine/observe-views.ts:1560-1585`).
- The checked-in test `tests/unit/sales-tails-delivery.test.ts:138-178` records 800 c for 100 bu, a second call as a no-op, and no charge on-time (read, not run).

## What is broken or missing for an agent

### G31-04 - The miss marker is added and immediately subtracted

In the same function, `missFunds[key]` is increased by the missed bushels (`market-system.ts:1070-1078`), then `settledFunds` (a copy) is decreased by the same bushels (`:1087-1097`), so the persisted `delivery_miss:<buyer>` value is unchanged from before the pass. Every sale-time reader of that marker therefore sees zero: `deliveryMissPenaltyCents` (`:1011-1019`), `settle_elevator`'s per-unit penalty and its marker clear (`src/farmbench/tools/registry/logistics.ts:1595-1596`, `:2020-2027`), `directDeliveryOutcome`'s late branch (`direct-channels.ts:167-196`) and co-op patronage's late check (`src/farmbench/tools/registry/community.ts:658-670`, `:783-790`).

**Why it matters:** the only surviving consequence of a miss is the standing drop and the cash post. Late-delivery detection and the per-unit penalty code are dead, and the co-op path can award the on-time +2 even after a miss.

**Fix:** choose one model. Either the Night pass charges the cash and leaves the marker at zero (then delete the sale-time marker reads and the +2-on-miss ambiguity), or it records the marker without charging cash and lets the sale settle it. Do not write and clear it in one pass.

### G31-07 - `sell_spot`'s missed-window branch can never fire

In `sell_spot`, `dueDay`/`dueYearIndex` are set to the current clock before `deliveryWindowMissed(dueDay, dueYearIndex, clock.day, clock.yearIndex)` is evaluated (`markets-tool-sell-spot.ts:852-867`), so the comparison is always equal and `daysLate` is always zero. The standing-penalty branch below it (`:875-901`) is dead. Caller `deliveryDay`/`deliveryYearIndex` are discarded (they are echoed in `ignoredArgs`, `:110-121`, `:853-858`).

**Fix:** read the delivery booking's due day (or the persisted miss marker) instead of the current day, or delete the branch.

## Evidence

- Source symbols: `applyDeliveryWindowMisses`, `deliveryWindowMissed`, `deliveryDaysLate`, `deliveryWindowStandingDelta`, `deliveryMissKey`.
- Live-caller chain: `createMarketSystem` Night tick (`market-system.ts:552-555`) -> `applyDeliveryWindowMisses` (`:1026`) -> cash post (`:1079-1085`) + standing write (`:1125-1132`).
- No dispatcher probe was run; the marker net-zero is read directly from the two loops.
