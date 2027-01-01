# Verification

Audit of `prompts/sales-prompts/31-haul-booking-queue-farmer.md`, re-derived
from the current tree on 2026-12-29. Evidence classes: `source-verified` and
`runtime-probed` (seed `1`).

## Prompt anchors resolved

All prompt-named additions exist in the current tree:

| Anchor | Location | Callers |
|---|---|---|
| `ELEVATOR_DAILY_BU_CAP` | `src/farmbench/tools/registry/logistics.ts:120` | `receivingCapacityBu` (`:142`) |
| `rankHaulDestinations` | `logistics.ts:482` | `get_elevator_matrix`, `haul_load`, `settle_elevator`, `sell_spot`, `storage` overflow |
| `schedule_delivery` tool | `logistics.ts:1371` | registry |
| `haul_load` tool | `logistics.ts:1019` | registry |
| `elevatorQueueThroughput` | `src/farmbench/engine/elevator.ts:534` | `elevatorQueueCost` (`:132`), `elevatorBuyerAlternatives` (`:574`), `settle_elevator` |
| `applyDeliveryWindowMisses` | `src/farmbench/engine/market-system.ts:1049` | `createMarketSystem` night pass (`:573`) |
| `deliveryWindowStandingDelta` | `src/farmbench/engine/direct-channels.ts:205` | `applyDeliveryWindowMisses`, `sell_spot`, `community` |

## Source checks

- `ELEVATOR_DAILY_BU_CAP` is a fallback; `receiving.json` bands decide when the
  catalog is present (`logistics.ts:142-151`).
- `schedule_delivery` enforces `already + npcBooked + bushels > capacityBu`
  (`logistics.ts:1422`) and returns `SLOT_FULL` with `nextAvailableDay`.
- `haul_load` requires a same-day covering booking (`logistics.ts:1148`),
  charges engine freight (`distance × loads × 185`), and consumes the booking
  only after work-order creation succeeds.
- `settle_elevator` ignores caller prices (echoed in `ignoredArgs`), posts the
  queue idle cost and refuses `DELIVERY_DEFERRED` when the day's unloading
  capacity is exceeded.
- `applyDeliveryWindowMisses` posts `bushels × 8` c cash and applies
  `deliveryWindowStandingDelta`.
- `deriveBuyerTerms` reads `counterpartyStanding[channel.id]` without alias
  resolution, while `applyDeliveryWindowMisses` writes `productId`/`rankedBuyerId`;
  for the shared elevator that is `elevator` vs `spot_elevator`.

## Runtime checks (seed 1)

| Probe | Result |
|---|---|
| `run/probe-haul.ts` | cap `SLOT_FULL`, booking requirement `SLOT_REQUIRED`, payload 892, freight −777, receipt after 2 ticks, settle `DELIVERY_DEFERRED` |
| `run/probe-obs.ts` | observation and gate agree (4,000/5,000); `get_elevator_slots` arg rejected |
| `run/probe-matrix-edges.ts` | 24 % moisture default rejects all; `moisturePct` schema error; lot form ignores `bushels`; `processor` accepted/settled |
| `run/probe-miss.ts` | 4,000 c miss penalty per 500 bu; standing 64; booking removed |
| `run/probe-standing-price.ts` | standing 64 → basis −12 c/bu → settlement 225,310 → 220,930 |
| `run/probe-caller-price.ts` | caller price ignored; `settlementCents === cashDelta` 225,310 |
| `run/probe-year.ts` | standing persists across year boundary; `TRAFFICABILITY` → `HARNESS_ERROR`; `LIMIT_REACHED` |
| `run/probe-direct-premium.ts` | direct channel ranked and settled through `settle_elevator` at 97 c/bu premium |

## Not verified

- A full 1,460-tick 365-day season was not run (≈1.65 s/tick → ~40 minutes).
  Season-level reachability of 5,000 bu/day harvest volume and the constancy of
  the NPC elevator queue across a year are therefore reasoned from source, not
  ticked.
- No live model provider was invoked (per prompt instruction).

## Verdict

**Partially works.** The loop is live and settles real cash and standing, but
the 5,000 bu/day booked-haul loop is blocked by the 892 bu truck payload, the
constant 4,000 bu NPC elevator queue, self-deferral at settlement, and the
unregistered `TRAFFICABILITY` result code.

## Implementation verification (2026-12-31)

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts` | 11 pass, 0 fail (new regression suite covering F-01..F-12, F-15). |
| `bun test tests/unit/entity-readiness/competitors-elevator-queue.test.ts` | 9 pass, 0 fail. |
| `bun test tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts` | 10 pass, 0 fail. |
| `bun test tests/unit/sales-tails-delivery.test.ts` | 5 pass, 0 fail. |
| `bun test tests/unit/engine/physical-delivery-hauling.test.ts -t "haul_load charges freight"` | Fails on pre-existing stale `queuedBu` expectation (`2250` vs current `4500`; the test expected `queueWaitHours: 0` with a 4.5h queue). Not introduced by these edits. |
| `bun test tests/unit/engine/physical-delivery-hauling.test.ts -t "missed buyer"` | 1 pass. |
| `bun test tests/haul-capacity.test.ts` + `tests/unit/final-equip-grain-truck.test.ts` | haul-capacity 4 pass; final-equip 5 pass, 1 pre-existing failure on `scheduleHaulBooking` for a lot absent from state. |
| `bunx biome check <touched files>` | 0 errors; 5 pre-existing `noShadow` warnings in `logistics.ts`/`market-system.ts`. |
| `bun run lat check` | 262 pre-existing errors across the repo (missing `@lat` sections etc.); no new error from touched files after removing an unsupported test tag. |
| `bun run types` | Not completed: `tsc --noEmit` exceeded the 180 s cap and was terminated (`SIGTERM`) — environment-limited. |

### Probes re-run (seed 1)

| Probe | Result after fixes |
|---|---|
| `run/probe-haul.ts` | matrix `OK`, `npcBookedBu: 0` for co-op; `elevatorOverNpc` `SLOT_FULL` with `nextAvailableDay: 203` (was `null`); `bookCoop5000` `OK`; `overbookCoop` `SLOT_FULL` with `nextAvailableDay: 201`; `haulOverPayload` 1,000 bu now `OK` (`truckLoads: 2`); second haul `TRUCK_ALREADY_BOUND` (registered, no `HARNESS_ERROR`); `settle` `OK`, `settlementCents: 450620`. |
| `run/probe-obs.ts` | `get_elevator_slots {day:200}` now `OK`; gate still reports 4,000/5,000 occupancy; 1,000 bu booking `OK`, follow-up 500 bu `SLOT_FULL`. |
| `run/probe-matrix-edges.ts` | crop form defaults `moisturePct: 15` and all destinations `accept`; `moisturePct: 15` call `OK`; lot form ranks `quantityRanked: 100` for a 500 bu lot; `processor` now `VALIDATION_ERROR` with available destinations; destinations exclude `direct_csa`. |
| `run/probe-miss.ts` | standing 44 (started from reputation 50); `deriveBuyerTerms` now prices `spot_elevator.basisCentsPerBu: -52`; miss notice enabling tool is `schedule_delivery`. |
| `run/probe-loop.ts` | both 892 bu hauls `OK` with `deferredBu: 0`; both receipts `settle_elevator` `OK` with `reconciles: true` (no `DELIVERY_DEFERRED`). |
| `run/probe-year.ts` | trafficability now returns `PRECONDITION_FAILED` with `reason: 'TRAFFICABILITY'`, not `HARNESS_ERROR`. |

### Residual limitations

- A full 1,460-tick year was not ticked (same environment limit as the original
  audit).
- `bun run types` was not completed within the per-command time cap.
