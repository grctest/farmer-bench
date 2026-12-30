# Findings and fixes — elevator-matrix farmer

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified` (no runtime probe).

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localised schema/document/helper drift).

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| EM-01 | High | `sell_spot` skips the delivery gate in the canonical `standard` run and writes buyer reputation to a storage-structure id | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — delete the private `hasDeliveryInfrastructure` override in the `enforceDelivery` computation and use `effectiveDeliveryEnforcement(state, input['enforceDelivery'])` directly (the same accessor `haul_load`/`settle_elevator` use), or add `state.configId === 'standard'` to `hasDeliveryInfrastructure` so it matches `deliveryEnforcementEnabled` |
| EM-02 | High | `sell_spot(scheduleHaul:true)` returns `DELIVERY_SCHEDULED`, a committed booking the shared classifier reports as `rejected` | `src/farmbench/tools/registry-types.ts` — add `'DELIVERY_SCHEDULED'` to `ACCEPTED_TOOL_RESULT_CODES` (or `INFORMATIONAL_TOOL_RESULT_CODES`); then `toolStatusForCode('DELIVERY_SCHEDULED') === 'ok'` |
| EM-03 | Medium | Shared NPC elevator queue leaks into non-elevator destinations in ranking, haul and settlement | `src/farmbench/tools/registry/logistics.ts` — pass `dest` into `competitorQueueBuForDay(state, state.clock.day, dest)` inside `unifiedReceivingQueue` and use `competitorQueueBuForDay(state, state.clock.day, channel.id)` (or a per-destination map) for `occupancyShare` in `rankHaulDestinations` |
| EM-04 | Medium | Booking capacity exceeds the single-day 5,000-bu unloading throughput for coop/processor; `settle_elevator` then refuses `DELIVERY_DEFERRED` after freight is posted | `src/farmbench/tools/registry/logistics.ts` — cap `schedule_delivery` and `scheduleHaulBooking` at `min(receivingCapacityBu, ELEVATOR_UNLOADING_RATE_BU_PER_HOUR × ELEVATOR_OPERATING_HOURS_PER_DAY)` or make the throughput rate/daily capacity per receiving key and use the same value in both gates; surface the split-booking requirement in the rejection data |
| EM-05 | Medium | `settle_elevator` drops buyer premium/basis when the destination is no longer in the freshly filtered ranking | `src/farmbench/tools/registry/logistics.ts` — resolve the realized terms for the named destination from `deriveBuyerTerms`/`engineBuyerTermsOverrides` directly (or pass the destination through `destinationRealizedPriceCents` without the capacity re-filter) so booked destination terms survive settlement |
| EM-06 | Medium | `sell_spot(scheduleHaul:true)` creates a `proposed` haul work order without the activation hint; the evening booking is due today and cannot be activated until the next day | `src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking` — when no truck is bound, include `workOrderStatus: 'proposed'`, `enablingTool: 'activate_work_order'` and `activationArgs` in the result; in `markets-tool-sell-spot.ts` book the delivery for the next receiving slot when the phase cannot complete a haul |
| EM-07 | Medium | Effective buyer standing is split across `get_market_standing` and `get_reputation`; neither returns the score that will price the next settlement | `src/farmbench/tools/registry/market-channels.ts#get_market_standing` (or `community.ts#get_reputation`) — include a per-buyer row from `getBuyerStanding(state, buyerId)`: `{buyerId, score, band, priceMultiplier, termsMultiplier, blacklisted}` |
| EM-08 | Low | `get_elevator_matrix` hand-written schema omits `crop_id` (handler accepts it) and declares no `moisturePct`, so its echo branch is unreachable through the closed schema | `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix.inputSchema` — add `crop_id` (or rely on alias expansion from a declared `crop_id`) and drop the unreachable `input['moisturePct']` read |
| EM-09 | Low | `sell_spot`'s missed-window branch compares the current day to itself and is dead | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — remove the unreachable branch or derive lateness from the consumed booking's due day before settlement |
| EM-10 | Low | A scheduled delivery deadline carries no enabling tool | `src/farmbench/engine/observe-alerts.ts#scheduledDeadline` — for `item.kind === 'delivery'` add `enablingTool: 'haul_load'` (or `settle_elevator` when `storageStructureId === 'elevator'`) |
| EM-11 | Low | `getBuyerStanding.deliveryMissPenaltyCents` is hard-coded to 0 and the legacy `deliveryMissPenaltyCents(funds)` has no live caller | `src/farmbench/engine/buyer-standing.ts` — remove the always-zero field or compute it from a live authority; `src/farmbench/engine/market-system.ts` — mark the legacy helper deprecated-only or delete it and its exports |
| EM-12 | Low | `ScaleTicket` has no live reference; `elevatorSettlementCents` and `elevatorSettlementWithReputation` are advisory-only | `src/farmbench/engine/elevator.ts` — annotate them as published advisories, and either wire `ScaleTicket` into the settlement ticket or drop it; keep the docs pointing to `buildSettlementTicket` |

## Detail and regression scenarios

### EM-01 — `sell_spot` bypasses delivery in the standard ruleset

- **Evidence:** `markets-tool-sell-spot.ts` `hasDeliveryInfrastructure` returns `false` when `state.elevator === undefined` and `configId` is `standard`; `deliveryEnforcementEnabled(state)` (`market-system.ts`) returns `true` for `standard`. The `enforceDelivery` expression therefore resolves `false`, and `deliveryDest` falls back to `preflightLot.storageStructureId` (a bin id) or `elevator`, which `recordBuyerSale` writes into `state.reputation.counterparties`.
- **Fix:** use `effectiveDeliveryEnforcement`, mirroring `haul_load`/`settle_elevator`.
- **Positive regression:** fixed-seed standard opening, stock a corn lot in a bin, call `sell_spot` in evening with no booking → expect `DELIVERY_REQUIRED` (`enablingTool: haul_load`), no cash, no reputation change.
- **Negative regression:** after `schedule_delivery` + `haul_load` completes (lot at `elevator`), `sell_spot` settles and `recordBuyerSale` lands on the `elevator` standing key, not a bin id.

### EM-02 — `DELIVERY_SCHEDULED` status

- **Evidence:** `sellSpotToolEntries` returns `{...result}` with `code: 'DELIVERY_SCHEDULED'`; `toolStatusForCode` is not aware of that code in either success set, so it returns `'rejected'`; `invokeToolCore` then increments `session.failureCounts`.
- **Fix:** add the code to `ACCEPTED_TOOL_RESULT_CODES`.
- **Positive regression:** call `sell_spot` in the standard ruleset with `scheduleHaul: true` on an undelivered bushel lot → envelope `status: 'ok'`, `code: 'DELIVERY_SCHEDULED'`, a `DELIVERY-*` row in `state.scheduled`.
- **Negative regression:** fill the receiving day to capacity, call the same path → `SLOT_FULL` with `status: 'rejected'` and no booking row.

### EM-03 — shared NPC queue leak

- **Evidence:** `unifiedReceivingQueue` calls `competitorQueueBuForDay(state, state.clock.day)` with no `dest`; `rankHaulDestinations` builds `occupancyShare` from the same unscoped call. The helper's own filter returns 0 for non-shared dest only when `dest` is supplied.
- **Fix:** pass `dest`/`channel.id` at both call sites.
- **Positive regression:** seed NPC arena with 4,800 bu on the day; call `get_elevator_matrix` for a `coop_contract` offer → the co-op queue is not inflated by that 4,800 bu, and `settle_elevator`/`haul_load` to `coop_contract` does not return `DELIVERY_DEFERRED` because of it.
- **Negative regression:** the same 4,800 bu still suppresses inflates `spot_elevator`'s queue (shared elevator keeps the filter).

### EM-04 — capacity vs throughput mismatch

- **Evidence:** `receiving.json` gives `coop_contract` 6,000 and `processor` 8,000 bu/day; `elevatorQueueThroughput` defaults to 500 bu/h × 10 h = 5,000; `haul_load` reports `deferredBu` but does not refuse, and `settle_elevator` refuses `DELIVERY_DEFERRED` after freight + handling posted.
- **Fix:** align the booking gate to the throughput that settlement enforces (or make throughput per receiver).
- **Positive regression:** `schedule_delivery` for 6,000 bu to `coop_contract` is refused or the matrix only ranks a bookable 5,000-bu load; settlement of a 5,000-bu load succeeds.
- **Negative regression:** a 5,000-bu load to the shared elevator still books and settles; `DELIVERY_DEFERRED` still fires when the queue has no free daily throughput.

### EM-05 — settlement premium drop

- **Evidence:** `settle_elevator` recomputes `rankHaulDestinations` and only passes offers when `ranked.some(o => o.buyerId === dest)`; `rankHaulDestinations` excludes any channel whose current `remainingReceivingBu < lot.quantity`.
- **Fix:** resolve terms by destination without the capacity re-filter.
- **Positive regression:** haul a lot booked to `coop_contract` (2% catalog premium); before settlement let another booking consume the day's remaining capacity, then settle → the seller still receives the coop premium/basis for the booked destination.
- **Negative regression:** an unbooked/unknown destination still gets no premium.

### EM-06 — hidden activation on the helper path

- **Evidence:** `scheduleHaulBooking` returns `createOperationWorkOrder`'s result (status `proposed`, no enabling hint) unless a truck was bound; `sell_spot` is `E`-only while `activate_work_order` is `M/A/E`-only and the booking is for `state.clock.day`.
- **Fix:** add `enablingTool: 'activate_work_order'` + `activationArgs` and book for the next receiving slot.
- **Positive regression:** `sell_spot(scheduleHaul:true)` without `truckId` returns the activation args; the next morning `activate_work_order` completes the haul and no `DELIVERY_WINDOW_MISSED` notice is emitted for the booking.
- **Negative regression:** a booking left unactivated through the next night is still charged 8 c/bu and `DELIVERY_WINDOW_MISSED` with standing delta.

### EM-07 — split standing read

- **Evidence:** `get_market_standing` returns only `counterpartyStanding` (delivery map); `get_reputation` returns the score graph; `getBuyerStanding` (the blend) has no public read.
- **Fix:** surface `getBuyerStanding` rows on one of the read tools.
- **Positive regression:** after a sale and a miss, one tool call shows the pre-computed `score`, `band` and `priceMultiplier` that the next `settle_elevator` would use.
- **Negative regression:** an untouched buyer reads neutral 50 and multiplier 1.0.

### EM-08 — matrix schema drift

- **Positive regression:** `exportToolSchemas()` for `get_elevator_matrix` declares `crop_id` and dispatch accepts both `crop`/`crop_id`.
- **Negative regression:** an unknown key is still rejected by the closed schema.

### EM-09 — dead `sell_spot` miss branch

- **Positive regression:** a `sell_spot` settle after hauling a lot whose booking was for a previous day is charged/standing-adjusted once (or the branch is gone and `applyDeliveryWindowMisses` is the only authority).
- **Negative regression:** the same-day `sell_spot` in evening still settles normally with no false miss.

### EM-10 — delivery deadline enabling tool

- **Positive regression:** the deadlines wall row for a pending `delivery` scheduled item carries `enablingTool: haul_load` (or `settle_elevator`).
- **Negative regression:** non-delivery deadline kinds keep their existing enabling tools.

### EM-11 — stale zero penalty field

- **Positive regression:** `getBuyerStanding` / `settle_elevator` no longer publish a money-shaped `deliveryMissPenaltyCents` that is always 0 (or publish the real amount).
- **Negative regression:** a delivered sale still prices with no miss deduction and the position clears the field.

### EM-12 — advisory helpers

- **Positive regression:** docs and schema reference `buildSettlementTicket` as the settlement authority; advisory helpers are clearly marked and no code path expects them to post cash.
- **Negative regression:** attempting to call the no-lot calculator `settle_elevator` still returns `PREVIEW_ONLY` with no state change.

## Notes on what is NOT a finding

- `settle_elevator` ignoring caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` is intended and explicitly echoed; `settle_elevator` without a lot is `PREVIEW_ONLY` and posts nothing.
- `get_elevator_matrix` being advisory (no `rank_haul_destinations` tool) is intended; the live booking tools are `schedule_delivery`, `haul_load`, `sell_spot(scheduleHaul)`.
- Reputation-priced settlement (V30-01) and the ranked matrix (V30-02) are live in source.
