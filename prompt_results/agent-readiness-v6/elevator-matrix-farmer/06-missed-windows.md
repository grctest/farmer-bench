# Stage 6 — Missed windows and terminal rejections

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified`; no runtime probe.

**Stage verdict: Fully functional.** A missed delivery window has a real, once-keyed ledger consequence and changes buyer standing (which changes later prices); bookings are closed and the penalty is not double-charged. The window arithmetic is calendar-year safe.

## Complete trace

| Link | Symbol / source | Behaviour |
|---|---|---|
| When it runs | `market-system.ts#createMarketSystem` (line 573) inside `if (clock.phase === 'night')` | Scheduler-free Night pass; runs on every night tick (4th phase), after `settleDueForwardContracts` and before futures/storage/lending. |
| Detection | `market-system.ts#applyDeliveryWindowMisses` → `elevator.ts#deliveryWindowMissed(item.dueDay, dueYearIndex ?? clock.yearIndex, clock.day, clock.yearIndex)` | Missed when `absoluteCropDay(delivered) > absoluteCropDay(due)`, i.e. only after the day has fully passed (clock.day > dueDay). `absoluteCropDay = yearIndex*365 + day`, so a booking due in year N day 300 is not mistaken for a past day after rollover. |
| Penalty funds | None. The legacy `delivery_miss:<buyer>` funds key was retired; `applyDeliveryWindowMisses` no longer writes it. | The penalty is a direct ledger posting: `postMarketRealizedLoss(state, clock, 'delivery', Σ quantity × 8c, 'cash')` → debit `losses` / credit `cash`, measured by `marketRealizedLossObservation`. |
| Standing | `direct-channels.ts#deliveryWindowStandingDelta(daysLate)` → `clampStanding(current + delta)` written to `marketSalePaths.counterpartyStanding[buyer]`; `buyer = item.rankedBuyerId ?? item.productId ?? 'elevator'` | On any miss `daysLate ≥ 1`, so delta ≤ −6; a late-by-1-day miss is −6; capped at −15. Read across aliases (`spot_elevator` → `elevator`). |
| Notice | `NOTICE-DELIVERY-MISSED-<year>-<day>-<id>`, code `DELIVERY_WINDOW_MISSED` | Message names the booking, buyer and days late, then after the cash post the same notice is rewritten with `penaltyCents`, `realizedLossCents` and `enablingTool: MARKET_REALIZED_LOSS_ENABLING_TOOL`. |
| Booking removal | `scheduled: state.scheduled.filter(item => !missedIds.has(item.id))` | The booking row is removed in the same pass, so the next night cannot charge it again. `farmBookedUnits` on `competitors.elevatorSlots` is rebuilt from `state.scheduled` on the next competitor advance (`competitor-arena.ts`), so a missed booking stops occupying the mirrored slot. |
| Later price | see [05-reputation.md](05-reputation.md) | `getBuyerStanding` blends the reduced delivery standing into the score; `settle_elevator`/`sell_spot` and `get_elevator_matrix` basis read it. |
| Year boundary | `deliveryWindowMissed` uses absolute crop days; `dueYearIndex ?? clock.yearIndex` | A booking due day 364 of year 0 missed on year 1 day 1 yields `daysLate = 2` (365+1 − 364) and is charged once. |
| Observation | `buildObservation.cashFlow` includes the payable wall; `marketRealizedLossObservation` per category; `scheduledDeadline` shows remaining delivery bookings (`kind: 'delivery'`) as deadlines with `daysUntil`, but no enabling tool (EM-10). | Booking's own deadline row is removed once the booking is consumed or missed. |

## Terminal rejection codes (all registered in `tools/tool-codes.ts`)

| Code | Emitted by | State unchanged? | Actionable fields |
|---|---|---|---|
| `DELIVERY_REQUIRED` | `sell_spot` (enforceDelivery and not delivered, no `scheduleHaul`/`truckId`) | Yes | `crop`, `lotId`, `quantity`, `destination`, `enablingTool: haul_load` |
| `DELIVERY_DEFERRED` | `settle_elevator` (queue throughput deferred), `sell_spot` (queue deferred), `scheduleHaulBooking` → `haul_load` reports `deferredBu` only | `settle_elevator`: **No** (freight/handling already posted); `sell_spot`: Yes (checked before sale) | `lotId`, `dest`, `quantity`, `queuedBu`, `deferredBu`, `queueWaitHours` |
| `SLOT_REQUIRED` | `haul_load` when no same-day booking covers the bushels | Yes | `dest`, `bushels`, `booked`, reason naming `schedule_delivery` |
| `NOT_AT_ELEVATOR` | `settle_elevator` when `lot.storageStructureId !== 'elevator'` | Yes | `lotId`, reason, `enablingTool: haul_load`, `nextTool: activate_work_order`, pending haul `workOrderId`/`status`/`queuePosition` |
| `OUT_OF_HOURS` | `schedule_delivery` (and `scheduleHaulBooking` when not bypassed) | Yes | `dest`, `phase`, `deliverySlots`, `enablingTool` |
| `SLOT_FULL` | `schedule_delivery` / `scheduleHaulBooking` | Yes | `booked`, `farmBookedBu`, `npcBookedBu`, `capacityBu`, `nextAvailableDay` |

All six are in `TOOL_RESULT_CODES`; `toolStatusForCode` maps them to `rejected` (retryable), not `HARNESS_ERROR`.

## Edge cases checked

- **Booking consumption prevents a phantom miss.** A successful `haul_load` consumes the booking before completion; `applyHaulWorkOrder` also removes any matching row by destination + quantity. A completed haul therefore cannot be charged as a missed window.
- **No double penalty.** The booking is removed in the same Night pass that posts the loss; a replay of the same Night state re-derives the same removal from the pre-state but the committed state no longer has the row.
- **Horizon edge (informational).** A booking due on day 365 is not missed during the final Night because `clock.day == dueDay`; the miss would fire on the next Night after the 365-day horizon. This means a day-365 booking that is never hauled escapes the miss penalty. Not a correctness failure for an attempt that ends at day 365, but worth noting for horizon-boundary scoring.
- **No `delivery_miss:` funds reader remains live.** `deliveryMissPenaltyCents(funds, buyer)` is retained in `market-system.ts` for save compatibility only and is not called on any live path (EM-11).
- **`sell_spot` missed-window branch** is unreachable (EM-09): it compares the current day with itself, so `sell_spot` can never detect a missed window. Since `sell_spot` settles immediately (but only when delivered and enforceable), the real miss path is `applyDeliveryWindowMisses`.

## Gate checklist

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Scheduled items appear on the deadline wall; notices carry the loss amount after posting. |
| Reachable | Pass | Miss requires a `kind: 'delivery'` row in `state.scheduled` (written by `schedule_delivery` or `scheduleHaulBooking`) that is not consumed. |
| Executed | Pass | `createMarketSystem` night branch calls `applyDeliveryWindowMisses`; ledger post via `postMarketRealizedLoss`; booking removed. |
| Effective | Pass | Real cash loss (`8c/bu`), real standing move, real later-price effect. |
| Observable | Partial | Notice + observation loss totals + standing map; the deadline's own row has no enabling tool (EM-10). |
| Recoverable | Pass | `SLOT_REQUIRED` / `DELIVERY_REQUIRED` / `NOT_AT_ELEVATOR` name the next tool; a missed booking is closed so the agent can re-book for a new day. |
| Settled/durable | Pass | Ledger `losses`/`cash` posting; booking removal in `state.scheduled`; morning cash reads the ledger balance. |
| Year boundary | Pass | Absolute-day comparison handles rollover; `dueYearIndex` optional default current year. |

---

## Post-remediation status (2026-12-31)

EM-09 (dead `sell_spot` missed-window branch removed; `applyDeliveryWindowMisses` is the single authority) and EM-10 (delivery deadline enabling tool) are implemented and unit-test-verified. Stage remains fully functional. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
