# Stage 4 — Operating hours, slots and capacity (buyer's schedule)

Scope: `ELEVATOR_OPERATING_HOURS_PER_DAY`, finite slots contested with NPC farms, moisture disposition gate, double-booking/caller forgery, out-of-hours/dry-slot rejection.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `get_elevator_slots` (competitors, `*`, admits `day`/`dayIndex`); `schedule_delivery` (logistics, `M/A/E`, admits `deliveryDay`/`bushels`/`dest`); `get_elevator_matrix` (`*`, admits `dest`/`destination`/`quantityBu`/`lotId`); `haul_load` and `settle_elevator` (`M/A/E`). |
| Registration / availability | `foundation.ts:155-161` + `foundationToolEntries` (`:870-882`); `logistics.ts:491-611,617-852,853-932,933-1496`. All provider-visible (no placeholder flag); no domain prerequisites. |
| Handler | `elevatorSlotReport` (`foundation.ts:624-643`) reads `state.competitors.elevatorSlots`; `schedule_delivery` validates `deliveryDay` 1..365, positive bushels, checks `bookedDeliveryBu` against `ELEVATOR_DAILY_BU_CAP` and returns `SLOT_FULL` with `nextAvailableDay` (`logistics.ts:862-930`); `rankHaulDestinations` builds buyer terms with `operatingHoursPerDay: ELEVATOR_OPERATING_HOURS_PER_DAY` (`:338`). |
| Engine mutation | `scheduleHaulBooking` appends a `kind:'delivery'` item to `state.scheduled` and creates a `haul` work order (`logistics.ts:417-489`). `elevatorQueueCost`/`elevatorQueueThroughput` use 500 bu/h × 10 h = 5,000 bu/day (`elevator.ts:39-41,139-164,431-468`); `settle_elevator` returns `DELIVERY_DEFERRED` when queue capacity is exceeded (`logistics.ts:1067-1080`). |
| Scheduler / Night caller | `competitor-arena.ts#createCompetitorSystem` (`competitor-arena.ts:134-186`, tick slot `competitors`) regenerates 7 daily slots every day with 40% NPC booking (`ELEVATOR_NPC_SHARE_PCT`, `:23`, `elevatorSlots`, `:88-112`). |
| Persisted state + invariants | `state.competitors.elevatorSlots` (`advanced-systems-state.ts:170-186`, validated `invariants-advanced-systems.ts:613-626`); `state.scheduled` delivery items (`invariants.ts:831-832,942-943,996+`). |
| Observation / alert | `observe-views.ts:895-916` elevator slice; `observe-alerts.ts:1350-1360` fully-booked slot alert naming `get_elevator_slots`. |
| Ledger / NAV settlement | Freight posts `marketing`/`cash` in `haul_load` (`logistics.ts:788-804`); queue idle posts `marketing`/`cash` in `settle_elevator` (`:1344-1363`). NAV reads cash (`scoring.ts:508`). |
| Exact source symbols | `elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY` (41), `#ELEVATOR_UNLOADING_RATE_BU_PER_HOUR` (39), `#elevatorQueueThroughput` (431), `#buyerDispositionForMoisture` (373), `#elevatorMoistureDisposition` (347); `logistics.ts#ELEVATOR_DAILY_BU_CAP` (86), `#bookedDeliveryBu` (357), `#scheduleHaulBooking` (418), `#rankHaulDestinations` (262); `competitor-arena.ts#elevatorSlots` (88), `#createCompetitorSystem` (134). |
| Evidence class | source-verified; catalog `delivery_slots` is a committed artifact (`markets.json:25`). No runtime probe. |

## Full trace

`TOOL_REGISTRY` (`registry.ts:380`) → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (`:498`, phase `M/A/E` for booking/settlement) → dispatcher validation (`:1169`; `deliveryDay` and `bushels` are in the closed fallback schema) → `normalizeToolArgKeys` → `invokeTool` → `schedule_delivery`/`scheduleHaulBooking` checks `bookedDeliveryBu` + `ELEVATOR_DAILY_BU_CAP` and appends a delivery item → `haul_load` requires a same-day booking (`SLOT_REQUIRED`, `logistics.ts:683-701`) and consumes it → engine queue math (`elevatorQueueThroughput`, 10 h/day) gates `settle_elevator` with `DELIVERY_DEFERRED` → Night `competitors` system regenerates slots → observation/alert publish slot state → freight and queue-idle post to ledger → NAV reads cash → `assertStateInvariants` validates scheduled items and slot arrays.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Four tools uniquely registered; schemas admit day/bushels/dest. |
| Reachable | Pass | Booking is a public tool; no hidden state required. |
| Executed | Pass | Bookings create real `state.scheduled` items; queue math gates settlement. |
| Effective | **Partial** | Daily capacity and NPC share affect quotes/queue cost, but the catalog `delivery_slots:["morning","afternoon"]` (`markets.json:25`) is read only by the forward-contract tool and observation (`markets.ts:329-354`, `observe.ts:1380`); no `OUT_OF_HOURS` rejection exists for spot deliveries (`EB-04`). `buyerDispositionForMoisture` is an alias of the disposition helper consumed only by `elevatorBuyerAlternatives` (ranking), not by `settle_elevator` (`EB-01`). |
| Observable + recoverable | **Partial** | Slots observable, but farm bookings are not reflected in `elevatorSlots.bookedUnits`, which are regenerated each tick (`EB-05`). `SLOT_FULL` returns `nextAvailableDay` (recoverable). |
| Settled + durable | **Partial** | Delivery items persist; slots are rebuilt each tick, losing any slot-level reservation (`EB-05`). |
| Repeatable + economical | Pass (source) | `SLOT_FULL`/`DELIVERY_DEFERRED` guard paths fail safely; no runtime re-probe. |

Stage verdict: **Partially functional** — finds `EB-01` (High), `EB-04` (Medium), `EB-05` (Medium).
