# The haul booking queue farmer — agentic readiness audit (v2 re-check)

**Verdict: ready with caveats.** The 5,000-bushel day cap, per-buyer receiving bands, freight, queue wait and missed-window standing penalties all bind state and are visible before booking. Two gaps remain: the cap is enforced at booking time only (not directly inside `haul_load`), and `sell_spot` derives a missed-window standing hit from caller-supplied `deliveryDay` values rather than a real booking.

## Method and evidence labels

- Grounded in `README.md` and non-test `lat.md` docs (`events-markets`, `marketing-channels`, `machinery-labor`, `community-welfare`, `simulation`, `validity-evidence`, `agent-readiness`).
- All claims are **source-verified** by opening cited files and tracing live callers; no runtime probe completed (see prompt 29 README). No result is fabricated.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Slot depth, freight, queue and standing surfaced by `get_elevator_matrix`. |
| 2. Daily cap | [stage-2-daily-cap.md](stage-2-daily-cap.md) | Per-buyer bands enforced at booking; `haul_load` relies on a prior booking. |
| 3. Destination ranking | [stage-3-destination-ranking.md](stage-3-destination-ranking.md) | `rankHaulDestinations` is live via four callers and selects the load's buyer. |
| 4. Queue | [stage-4-queue.md](stage-4-queue.md) | Wait and idle cost are charged and can defer settlement. |
| 5. Booking | [stage-5-booking.md](stage-5-booking.md) | Bookings mutate `scheduled`; haul consumes them and posts freight. |
| 6. Missed windows | [stage-6-missed-windows.md](stage-6-missed-windows.md) | Night sweep penalises real misses; spot path uses a caller date. |
| 7. Standing | [stage-7-standing.md](stage-7-standing.md) | Standing changes are observable and priced into later sales. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/freight/standing effects; no haul reference scenario. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts

- `ELEVATOR_DAILY_BU_CAP = 5000` at `tools/registry/logistics.ts:103`; per-buyer bands from `catalog/data/grain-handling/receiving.json` at `:112-118`; `receivingCapacityBu` at `:128-137`.
- Booking cap check: `scheduleHaulBooking` (`:598-752`) at `:642-659`; `schedule_delivery` (`:1182-1288`) at `:1232-1265`.
- Ranking: `rankHaulDestinations` (`:435-527`) → `elevatorBuyerAlternatives` (`engine/elevator.ts:585-664`); live callers at `logistics.ts:798,950,1444` and `tools/registry/markets-tool-sell-spot.ts:247`.
- Queue: `elevatorQueueThroughput` (`engine/elevator.ts:545-582`) via `elevatorQueueCost` (`:149-174`); live at `logistics.ts:991` and `markets-tool-sell-spot.ts:589`.
- Misses: `applyDeliveryWindowMisses` (`engine/market-system.ts:743-...`) live at `:325` (night); `deliveryWindowStandingDelta` (`engine/direct-channels.ts:199-205`).
