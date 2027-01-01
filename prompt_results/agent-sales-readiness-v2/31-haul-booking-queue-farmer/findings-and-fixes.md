# Findings and fixes

Audit of `prompts/sales-prompts/31-haul-booking-queue-farmer.md` against the
current tree on 2026-12-29. Evidence classes: `source-verified` and
`runtime-probed` (fixed seed `1`; probes and raw JSON outputs in `run/`).

## Verdict on the suspected dead seam

The prompt suspects `rankHaulDestinations` and `elevatorQueueThroughput` are
advisory reads that never bind a booked haul. **That suspicion is only partly
right.**

- `rankHaulDestinations` has live callers (`get_elevator_matrix`, `haul_load`,
  `settle_elevator`, `sell_spot`, storage overflow) and does change the buyer
  when the agent books the ranked destination. It does not override an existing
  booking: `haul_load` prefers the booked buyer.
- `elevatorQueueThroughput` is live and its output is **not** notice-only: the
  queue idle cost is posted to cash at `settle_elevator` (`logistics.ts:2098`)
  and an overfull day returns `DELIVERY_DEFERRED` (`logistics.ts:1756`). It does
  not delay settlement in time, and `haul_load` reports but never charges its
  own `queueIdleCents`.
- `ELEVATOR_DAILY_BU_CAP` is a real cap (via `receivingCapacityBu`) but is only
  the fallback; the catalog per-buyer bands decide.

The real blockers are elsewhere: an unregistered `TRAFFICABILITY` result code,
the constant 4,000 bu NPC elevator queue, a single-truck 892 bu payload against
a 5,000 bu slot, self-deferral from the farm's own booking, and the broken
crop/quantity matrix preview.

## Severity-ranked findings

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | High | `haul_load` on an untrafficable field returns the raw work-window code `TRAFFICABILITY`; the dispatcher rewrites it to `HARNESS_ERROR` (`tool haul_load returned unregistered result code TRAFFICABILITY`). After three failures the session locks (`LIMIT_REACHED`). | `run/probe-year.out.json` `year1Attempts`; `src/farmbench/engine/work-windows.ts:224`; `src/farmbench/tools/tool-codes.ts:750`; `src/farmbench/runner/dispatcher.ts:1615`. | Add `TRAFFICABILITY` to `TOOL_RESULT_CODES` or map it at `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1097`) to a registered code with `enablingTool: 'manage_work_windows'`. |
| F-02 | High | The published 5,000 bu/day slot cannot be hauled in a day with the farm's truck: payload `floor(50,000 / 56) = 892` bu (`truckCapacityBu`), a haul completes two phases later, and night is `PHASE_NOT_ALLOWED`. The unhauled remainder becomes an 8 c/bu missed-window loss. | `run/probe-haul.out.json` `haulOverPayload: PAYLOAD_EXCEEDED capacityBu 892`, `receipt` after `ticksToReceipt: 2`; `run/probe-loop.out.json` `haul2 PHASE_NOT_ALLOWED`; `src/farmbench/engine/freight.ts:26`; `src/farmbench/engine/crop-haul.ts:391`. | Allow `haul_load` to take `truckLoads` (charge `loads × distance × 185`, create one work order per load) or set the daily receiving band to the reachable single-truck day until multi-load hauling exists. |
| F-03 | High | The shared elevator is permanently 4,000/5,000 occupied: `competitorQueueBuForAbsoluteDay` ignores `absoluteDay` and returns the constant roster sum. `schedule_delivery` leaves the farm 1,000 bu/day and always returns `nextAvailableDay: null` for larger requests. | `run/probe-haul.out.json` `elevatorOverNpc: SLOT_FULL booked 4000 npcBookedBu 4000 nextAvailableDay null`; `run/probe-obs.out.json`; `src/farmbench/engine/competitor-arena.ts:242` (`void absoluteDay;`). | Make `competitorQueueBuForAbsoluteDay` use a day-specific seeded roster / the rolling `elevatorSlots` projection; test that `nextAvailableDay` is `null` only when a real 8-day scan fails. |
| F-04 | High | `settle_elevator` returns `DELIVERY_DEFERRED` for a load already at the elevator because `unifiedReceivingQueue` adds the farm's own unconsumed booking and applies the 4,000 bu shared-elevator NPC queue to every destination. | `run/probe-loop.out.json` `settle: DELIVERY_DEFERRED queuedBu 7216 deferredBu 892`; `run/probe-haul.out.json` `queuedBu 8108`; `src/farmbench/tools/registry/logistics.ts:598-624` (`competitorQueueBuForDay(state, day)` without `dest`). | Pass `dest` into `competitorQueueBuForDay`; exclude the farm's own unconsumed booking (or consume the booking before computing the queue) so a receipt can settle. |
| F-05 | High | `get_elevator_matrix` without a lot defaults moisture to the catalog harvest midpoint (24 % corn) and marks every buyer `reject` with `netRevenueCents: 0`. `moisturePct` cannot be supplied (schema `additionalProperties:false`). | `run/probe-matrix-edges.out.json` `cropForm.moisturePct: 24`, all `disposition: reject`; `withMoisture: VALIDATION_ERROR`; `src/farmbench/tools/registry/logistics.ts:900-903`. | Add `moisturePct` to the schema and default a crop-only query to the drying gate (or a stated dry 15 %), not the harvest midpoint. |
| F-06 | Medium | Elevator delivery-window standing is written under `counterpartyStanding.elevator` but `deriveBuyerTerms` reads `counterpartyStanding['spot_elevator']`, so an elevator miss never changes haul basis or settlement price. | `run/probe-miss.out.json`: `counterpartyStanding {elevator:64}`, `deriveBuyerTerms` has no `spot_elevator`, `rankedAfterMiss spot_elevator basisCents 0`; `src/farmbench/tools/registry/logistics.ts:405-435`; `src/farmbench/engine/buyer-standing.ts:41-70`. | In `deriveBuyerTerms`, resolve via `standingKeyForBuyer(state, channel.id)` (or read `buyerStandingAliases`) instead of `standing[channel.id]`; write misses through `standingKeyForBuyer`. |
| F-07 | Medium | `haul_load` reports `queueIdleCents`/`deferredBu` but posts only freight; the queue idle cost lands only at `settle_elevator`, and the queue never delays settlement to a later day. | `run/probe-haul.out.json` `queueIdleCents 27972`, `deferredBu 892`, `cashDeltaAfterHaul -777`; `src/farmbench/tools/registry/logistics.ts:1175-1180`, `:1309-1330`, `:2093-2111`. | Post the idle cost in `haul_load` or drop the pre-harvest `queueIdleCents` field; refuse (`DELIVERY_DEFERRED`) in `haul_load` when `deferredBu > 0`, matching settlement. |
| F-08 | Medium | `schedule_delivery` accepts any destination string. A booking to `processor` (a receiving band with no market channel) hauls and settles at the raw 460 c/bu quote through `settle_elevator`. | `run/probe-matrix-edges.out.json` `unlistedDest: schedule OK, haul OK, settle OK, dest processor, realizedPriceCentsPerBu 460`. | Validate `dest` against `catalog.markets.channels` (or an allowlist of receiving-only buyers) in `schedule_delivery` and return `VALIDATION_ERROR` with available ids. |
| F-09 | Medium | `get_elevator_matrix` with `lotId` ignores the caller's `bushels` (ranks the whole lot) and does not echo it in `ignoredArgs`. | `run/probe-matrix-edges.out.json` `lotForm.quantityRanked: 500` for `bushels: 100`; `src/farmbench/tools/registry/logistics.ts:886`. | Use the caller's `bushels` when supplied; echo it in `ignoredArgs` otherwise. |
| F-10 | Low | `rankHaulDestinations` ranks direct channels beside elevators. `direct_csa` is top for 500 bu of corn and `settle_elevator` pays its 22 % premium without the direct-channel labour cost. | `run/probe-standing-price.out.json` `baseline.ranked[0] direct_csa 278280`; a probe settled `direct_csa` at `realizedPriceCentsPerBu: 537` via `settle_elevator`. | Restrict the elevator matrix to elevator-type channels, or route direct-channel offers to `sell_direct` and charge `directLabourCostCents`. |
| F-11 | Low | `get_elevator_slots` rejects any argument (`{day:200}` → `VALIDATION_ERROR: must NOT have additional properties`) although `observe-views.ts` advertises it as the per-slot enabling tool. | `run/probe-obs.out.json` `slots.code VALIDATION_ERROR`; `src/farmbench/tools/registry/foundation.ts:254`. | Add optional `day`/`dayIndex` to the schema or drop the argument from the advertised call. |
| F-12 | Low | A missed delivery-window notice names `enablingTool: 'manage_markets'` (the market realized-loss tool) for a haul booking. | `run/probe-miss.out.json` `missNotices[0].enablingTool manage_markets`. | Set `enablingTool: 'schedule_delivery'` for `kind: 'delivery'` notices. |
| F-13 | Info | `selectElevatorBuyer` (`elevator.ts:658`) has no live caller in `src/` (only tests and public barrels); `rankHaulDestinations` explicitly calls `elevatorBuyerAlternatives`. | `rg "selectElevatorBuyer" src/ tests`: public exports + `tests/unit/engine/physical-delivery-hauling.test.ts`. | Treat as advisory API or wire it into the booking default. |
| F-14 | Info | `ELEVATOR_DAILY_BU_CAP` is the fallback only; catalog bands (5000/6000/8000/4000/2000) decide when the catalog is present. | `run/probe-haul.out.json` `receivingDestinations`; `logistics.ts:142`. | Reword the doc to name the catalog bands as the authority. |
| F-15 | Info | The generated `get_elevator_matrix` fallback arg list (`input-schema-fallbacks.json`) omits `crop` and `bushels` although the schema accepts them. | `src/farmbench/tools/input-schema-fallbacks.json` `tools.get_elevator_matrix`. | Regenerate the fallback from the explicit schema. |

## What passed

- **Daily cap** (`02-daily-cap.md`): `schedule_delivery` returns `SLOT_FULL`
  with `capacityBu`/`booked`/`nextAvailableDay`; `haul_load` returns
  `SLOT_REQUIRED` without a covering booking; `scheduleHaulBooking` shares the
  same cap.
- **Ranking** (`03-destination-ranking.md`): live caller chain and the ranked
  destination is honoured when booked; `rankingBypassed` and `rankedBuyerId`
  are reported.
- **Booking** (`05-booking.md`): booking + work order + freight charge + handling
  fee + lot transfer all mutate; receipt appears after two ticks.
- **Queue at settlement** (`04-queue.md`): wait computed from state; idle cost
  posted at `settle_elevator`; `DELIVERY_DEFERRED` exists for an overfull day.
- **Missed windows** (`06-missed-windows.md`): `applyDeliveryWindowMisses` runs
  on the night path, posts 8 c/bu cash, changes standing (−6 for 1 day), and
  removes the booking.
- **Standing** (`07-standing.md`): persists across the year rollover and moves
  coop basis by −12 c/bu (settlement 225,310 → 220,930).
- **Caller prices** (`08-settlement-and-evidence.md`): `priceCentsPerBu`,
  `basisCentsPerBu` and `premiumCentsPerBu` are ignored (`ignoredArgs`) and the
  engine quote settles (`realizedPriceCentsPerBu: 469`).
- **No dead helper on this lens:** `rankHaulDestinations`, `elevatorQueueThroughput`,
  `elevatorQueueWaitHours`, `elevatorQueueCost`, `applyDeliveryWindowMisses`,
  `deliveryWindowStandingDelta`, `remainingReceivingBu`,
  `receivingCapacityBu`, `canonicalDeliveryDest`, `haulDistanceKm`,
  `bookedDeliveryBu` all have live callers.

## Regression scenarios to add

- Positive: seed 1, day 200, `book 892 bu coop → haul 892 → tick 2 → settle`
  returns `OK` and `cashDelta === settlementCents`.
- Negative: same but `haul_load` on an untrafficable field returns a registered
  refusal code (not `HARNESS_ERROR`).
- Negative: `schedule_delivery` `5,001 bu` to the elevator returns `SLOT_FULL`.
- Negative: `settle_elevator` on a receipt after a partially hauled booking
  returns `OK` once the queue no longer counts the farm's own booking.
- Positive: after a one-day miss on the elevator, `deriveBuyerTerms` returns a
  negative basis for `spot_elevator` on the next ranking read.

## Implementation status

Implemented and verified on 2026-12-31. Regression coverage lives in
`tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts` (11 tests, all
passing) plus the report probes in `run/`.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`TOOL_RESULT_CODES`: `TRAFFICABILITY`, `TRUCK_ALREADY_BOUND`); work-window refusal now surfaces as `PRECONDITION_FAILED` with `reason: 'TRAFFICABILITY'`. | New test `TRAFFICABILITY is a registered result code and haul refuses a wet field`; `probe-year.ts` shows `PRECONDITION_FAILED`/`reason: TRAFFICABILITY`, no `HARNESS_ERROR`. Also registered the newly reached `TRUCK_ALREADY_BOUND` refusal. | Untrafficable hauls refuse with a registered domain code and enabling tool instead of locking the session as a harness failure. |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`haul_load`; auto multi-load, optional `truckLoads`, per-load GVW/axle/payload gate, freight on `truckLoads`); `src/farmbench/engine/scheduler/work-orders.ts` (`haul_grain.truckLoads`); `src/farmbench/engine/scheduler/index.ts` (`haulComplianceVerdict` per-load checks); `src/farmbench/tools/input-schema-fallbacks.json`. | New test `a 5,000 bu booking can be hauled in one multi-load call` (5,000 bu, 6 loads, freight posts); `probe-haul.ts` `haulOverPayload: OK` for 1,000 bu with `truckLoads: 2`. | `haul_load` can carry more than one truckload; oversized single calls split automatically and are charged for every trip. |
| F-03 | High | Implemented and verified | `src/farmbench/engine/competitor-arena.ts` (`competitorElevatorQueueUnitsForDay`, used by `competitorQueueBuForAbsoluteDay` and `elevatorSlots`). | New test `NPC elevator occupancy varies by day and exposes a quiet booking day`; `probe-haul.ts` `elevatorOverNpc.nextAvailableDay = 203` (was `null`). | Shared elevator has one weekly NPC cleanout day; NPC occupancy is no longer a constant 4,000 every day. |
| F-04 | High | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`unifiedReceivingQueue` passes destination to `competitorQueueBuForDay`; `rankHaulDestinations` uses per-channel NPC occupancy). | New test `the shared-elevator NPC queue is not charged to coop destinations`; `probe-loop.ts` both hauls and both settlements return `OK` and reconcile; `probe-haul.ts` matrix now reports `npcBookedBu: 0` for co-op. | The NPC shared-elevator queue only affects `elevator`/`spot_elevator`, and partial bookings settle without self-deferral. |
| F-05 | High | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`get_elevator_matrix` schema + invoke: `moisturePct`, drying-gate default). | New test `the crop-only matrix defaults to dry grain and accepts moisturePct`; `probe-matrix-edges.ts` now reports `moisturePct: 15`, `disposition: accept`, and `moisturePct: 15` call `OK`. | Crop-only matrix previews use the catalog drying gate instead of the 24% harvest midpoint. |
| F-06 | Medium | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`deriveBuyerTerms` resolves `standingKeyForBuyer` and reads the alias); `src/farmbench/engine/market-system.ts` (`applyDeliveryWindowMisses` writes through `standingKeyForBuyer` and seeds from buyer reputation). | New test `delivery standing under elevator lowers spot_elevator basis`; `probe-miss.ts` shows `spot_elevator.basisCentsPerBu = -52` alongside the elevator miss. | Elevator delivery misses now price into the next haul terms; first-miss standing starts from reputation, not a literal 70. |
| F-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`haul_load` refuses `DELIVERY_DEFERRED` when the queue cannot accept the offered load; pre-settlement fields renamed to `queueIdleEstimateCents` + `queueIdleChargedAt: 'settle_elevator'`); `lat.md/marketing-channels.md` clarified. | New test `haul_load refuses a queue that cannot accept the offered load`; `probe-haul.ts` and `probe-loop.ts` show `deferredBu: 0` and clean settlement reconciliation. | Deferred hauls no longer complete and silently defer costs; the queue idle cost is actually posted at settlement, and the pre-settlement readout is named as an estimate. |
| F-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`deliverableDestinationIds`; `schedule_delivery` validates `dest`); `tests/unit/final-equip-grain-truck.test.ts` refreshed to valid elevator/co-op destinations. | New test `schedule_delivery rejects destinations with no delivery channel`; `probe-matrix-edges.ts` now returns `VALIDATION_ERROR` for `processor` with the valid destination list. | Booking rejects receiving-only keys without a market channel and direct channels; `processor` can no longer be booked and settled at the raw quote. |
| F-09 | Medium | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`get_elevator_matrix` uses caller `bushels` when a lot is named). | New test `lot-form matrix ranks the caller bushels, not the whole lot`; `probe-matrix-edges.ts` `lotForm.quantityRanked = 100` for a 500 bu lot. | Matrix ranking scales to the requested partial haul quantity. |
| F-10 | Low | Implemented and verified | `src/farmbench/tools/registry/logistics.ts` (`rankHaulDestinations(..., includeDirect=false)` for matrix, haul and settlement; `sell_spot` keeps direct channels). | New test `the elevator matrix excludes direct channels`; `probe-matrix-edges.ts` destinations are now `coop_contract` and `spot_elevator` only. | Elevator matrix/haul/settle no longer advertise or price direct-channel premium without the direct labour cost. |
| F-11 | Low | Implemented and verified | `src/farmbench/tools/registry/foundation.ts` (`get_elevator_slots` explicit inputSchema with `day`/`dayIndex`). | New test `get_elevator_slots accepts day and dayIndex through its schema`; `probe-obs.ts` `slots.code = OK` for `{day: 200}`. | Per-slot read tool accepts its advertised optional day argument. |
| F-12 | Low | Implemented and verified | `src/farmbench/engine/market-system.ts` (`applyDeliveryWindowMisses` notice `enablingTool: 'schedule_delivery'`). | New test `delivery standing under elevator lowers spot_elevator basis` asserts notice enabling tool; `probe-miss.ts` notice follows the new wiring. | A missed haul-booking window points at the booking tool, not the market realized-loss tool. |
| F-13 | Info | Implemented and verified | `lat.md/marketing-channels.md` documents `selectElevatorBuyer` as an advisory wrapper with no registered tool caller; `rankHaulDestinations` remains the live path. | Documentation check; `physical-delivery-hauling.test.ts` `selectElevatorBuyer` equivalence test still passes. | None in runtime behavior. |
| F-14 | Info | Implemented and verified | `lat.md/marketing-channels.md` rewording: catalog receiving bands are the throughput authority, `ELEVATOR_DAILY_BU_CAP` is the fallback. | Documentation check (`lat check` has pre-existing unrelated errors; touched section introduces no new error). | None in runtime behavior. |
| F-15 | Info | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.json` (`get_elevator_matrix`: `crop`, `cropId`, `crop_id`, `bushels`, `moisturePct`, `quantity`; `haul_load`: `truckLoads`, `truck_loads`, `operator`). | `findTool('get_elevator_matrix')` schema test; new multi-load test exercises the `truckLoads` surface. | Legacy fallback vocabulary now matches the handler's accepted arguments. |

### Additional correctness fix discovered in scope

- `TRUCK_ALREADY_BOUND` (returned when the only haul truck is already bound to a
  live order) was not registered and surfaced as `HARNESS_ERROR`. Added it to
  `TOOL_RESULT_CODES` in `src/farmbench/tools/tool-codes.ts`; the
  `probe-haul.ts` second-haul step now returns `TRUCK_ALREADY_BOUND`.

