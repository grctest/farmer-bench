# Stage 6 - Missed windows

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Night caller | `createMarketSystem(...).run` -> `applyDeliveryWindowMisses(next, clock)` when `clock.phase === 'night'` (`src/farmbench/engine/market-system.ts:555`); installed at `src/farmbench/engine/systems.ts:207` |
| Handler | `applyDeliveryWindowMisses` (`market-system.ts:1026-1130`) |
| Detection | `state.scheduled` delivery items with quantity > 0 whose window `deliveryWindowMissed` |
| Effects | standing delta (`:1056-1059`), notice `DELIVERY_WINDOW_MISSED` (`:1060-1067`), cash penalty `postMarketRealizedLoss(... bushels * DELIVERY_MISS_PENALTY_CENTS_PER_BU ...)` (`:1071-1086`), removal of missed items (`:1117-1119`), fund bookkeeping (`:1069-1106`) |
| Recovery | notice carries `enablingTool: MARKET_REALIZED_LOSS_ENABLING_TOOL`; the agent can rebook with `schedule_delivery` |

## Rejection-code specificity

| Code | Where | Non-destructive? | Actionable? |
|---|---|---|---|
| `DELIVERY_REQUIRED` | `sell_spot` (`markets-tool-sell-spot.ts:371-383`) | yes, no mutation | offers `scheduleHaul:true` or haul/settle |
| `DELIVERY_DEFERRED` | `settle_elevator` (`logistics.ts:1618-1634`) | yes | queue data; retry after receiving clears |
| `SLOT_REQUIRED` | `haul_load` (`logistics.ts:1080-1090`) | yes, before mutation | `schedule_delivery` |
| `NOT_AT_ELEVATOR` | `settle_elevator` (`logistics.ts:1519-1562`) | yes | `haul_load`, plus pending-haul queue position |
| `SLOT_FULL` | `schedule_delivery` (`logistics.ts:1381-1399`) | yes | `nextAvailableDay` |

All five codes are registered in `src/farmbench/tools/tool-codes.ts`
(163, 218, 220, 232, 346, 402-403).

## Verified defect

- **E30-R4 (Low):** within `applyDeliveryWindowMisses` the miss bushels are
  added to `programsState.funds[delivery_miss:<buyer>]` (`market-system.ts:1077`)
  and then subtracted again in the same pass (`:1090-1103`) before the state is
  saved. `getBuyerStanding.deliveryMissPenaltyCents`
  (`buyer-standing.ts:132-138`) therefore reads zero for later sales unless
  another writer repopulates the fund. The cash penalty and standing drop are
  real; the per-bushel settlement penalty is effectively dead.

## Year boundary

Missed items are removed from `scheduled` and the standing record persists in
`extendedSystems.marketSalePaths`, which survives the year boundary with the
rest of `extendedSystems`. No year-boundary-specific miss handling was found
(`dueYearIndex` is honoured by the window comparison, `market-system.ts:1034-1039`).

## Stage verdict

**Fully functional for detection, cash penalty, standing and recovery
(source-verified)**; the miss-penalty fund hand-off is inconsistent (E30-R4).
