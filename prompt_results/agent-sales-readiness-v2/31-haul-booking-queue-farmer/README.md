# The haul booking queue farmer — agentic readiness audit (current-source re-run)

**Verdict: ready with caveats.** The per-buyer receiving cap, freight, queue wait and night missed-window penalties all bind state and are visible before booking. Open gaps: `sell_spot` derives a missed-window standing hit from caller-supplied dates rather than a persisted booking; a caller `dest` can bypass the net-revenue winner; the cap is enforced at booking (transitively at haul), and there is no dedicated haul reference scenario.

## Method and evidence labels

Docs-first grounding: root `README.md` plus non-test `lat.md` docs — `events-markets#Market report rhythm`, `marketing-channels#Elevator and freight`, `machinery-labor#Fuel and logistics`, `community-welfare#Counterparty reputation`, `tools#Tool registry`. Persona: fixed seed `--seed 1`, check slots/queue/freight, book, haul, verify standing and cash; deliberately overbook a day.

- **source-verified** — file opened, symbol and live-caller chain traced in current `src/`.
- **committed-artifact** — published JSON scenario inspected, not executed.

No live model provider and no dispatcher run (would write run artifacts outside the assigned folders); no runtime cash delta is claimed.

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Slot depth, freight, queue and standing surfaced by `get_elevator_matrix`. |
| 2. Daily cap | [stage-2-daily-cap.md](stage-2-daily-cap.md) | Per-buyer bands enforced at booking; `haul_load` relies on a prior booking. |
| 3. Destination ranking | [stage-3-destination-ranking.md](stage-3-destination-ranking.md) | `rankHaulDestinations` live via multiple callers, but a caller `dest` can bypass it. |
| 4. Queue | [stage-4-queue.md](stage-4-queue.md) | Wait and idle cost charged; deferred loads blocked from settlement. |
| 5. Booking | [stage-5-booking.md](stage-5-booking.md) | Bookings mutate `scheduled`; haul consumes them and posts freight. |
| 6. Missed windows | [stage-6-missed-windows.md](stage-6-missed-windows.md) | Night sweep penalises real misses; spot path uses a caller date. |
| 7. Standing | [stage-7-standing.md](stage-7-standing.md) | Standing changes are observable and priced into later sales. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/freight/standing effects; no haul reference scenario. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05 with symbol-level fixes. |

## Cross-cutting source facts (source-verified)

- `ELEVATOR_DAILY_BU_CAP = 5000` (`tools/registry/logistics.ts:103`); operative `receivingCapacityBu` (`:128-137`); checks at `:644` (`scheduleHaulBooking`) and `:1234` (`schedule_delivery`); `haul_load` booking gate `:960-978`.
- Ranking `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`engine/elevator.ts:585-664`, sort `:658-663`); callers `logistics.ts:798,950,1444`, `markets-tool-sell-spot.ts:247`, `storage.ts:1213`.
- Queue `elevatorQueueThroughput` (`engine/elevator.ts:545-582`) via `elevatorQueueCost` (`:149-174`); live at `logistics.ts:991`, `markets-tool-sell-spot.ts:589`, `settle_elevator` `:1495-1507`.
- Misses `applyDeliveryWindowMisses` (`engine/market-system.ts:743`) live at night `:325`; `deliveryWindowStandingDelta` (`engine/direct-channels.ts:199`).
- `selectElevatorBuyer` (`engine/elevator.ts:667-681`) has no internal caller — advisory API only.
