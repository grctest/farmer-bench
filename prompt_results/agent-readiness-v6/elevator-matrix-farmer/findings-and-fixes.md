# Findings and fixes — elevator-matrix farmer (v6)

Source-verified audit of the current tree. **No tests, no fixed-seed dispatcher probe, no model provider.** Primary evidence is source; `docs/reference/tools/*.json` shards are dated, working-tree-regenerated artifacts used only as corroboration. Evidence context for every row: seed `1` (not re-probed) · rulesetId `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks.

## Severity table

| ID | Sev | Finding | Primary symbol |
|---|---|---|---|
| C1 | Critical | `schedule_delivery` and `haul_load` exported schemas omit the args their handlers require (`bushels`/`dest`, `fieldId`/`field_id`, `dest`) | `registry.ts#mutationToolArgKeys`, `logistics.ts#schedule_delivery`/`haul_load` |
| C2 | Critical | `sell_spot` exported schema omits `lot_id`, `quantity` and `scheduleHaul`, so neither named-lot spot settlement nor the documented helper-booking path is expressible | `registry.ts#mutationToolArgKeys`, `markets-tool-sell-spot.ts#sellSpotToolEntries` |
| C3 | Critical | NPC arena books all 5,000 bu of every receiving day; named elevator destinations are permanently `SLOT_FULL` and `nextAvailableDay` is a mirage | `competitor-arena.ts#elevatorSlots`, `logistics.ts#schedule_delivery` |
| H1 | High | Buyer reputation is applied twice at elevator settlement (price × terms multipliers) and the regulator-compliance factor is dropped | `logistics.ts:1788, 1811-1814`, `market-sale-paths.ts:631`, `buyer-standing.ts:202-207` |
| H2 | High | At the default `standard` opening `sell_spot` bypasses delivery enforcement; `scheduleHaul`/`truckId` are silent no-ops and no freight/queue is charged | `markets-tool-sell-spot.ts#hasDeliveryInfrastructure:86-100`, `market-system.ts#deliveryEnforcementEnabled:269-294` |
| H3 | High | `get_elevator_matrix` crop/quantity and `dest` modes are stripped from the exported schema; only the lot form is callable | `registry.ts#readToolArgKeys`, `logistics.ts#getElevatorMatrix:809-821, 840` |
| H5 | High | Receiving-capacity truth split: matrix/rank eligibility use farm-only capacity, booking gate adds NPC bookings, so the matrix ranks unbookable buyers | `logistics.ts#remainingReceivingBu:151-166` vs `1346-1349` |
| M1 | Medium | A later haul completion overwrites `state.elevator`, dropping previously persisted settlement receipts | `crop-haul.ts:684-686`, `elevator.ts#persistElevatorSettlement` |
| M2 | Medium | Drying rate mismatch: ranking/`sell_spot` use catalog midpoint, `settle_elevator` hardcodes 8 c/bu/pt | `logistics.ts:463-467, 1658`, `markets-tool-sell-spot.ts:548-555` |
| M3 | Medium | Ticket `grade_discount` is a residual plug, not `gradeDiscountFromPriceCents`; can absorb reputation/book-value effects | `logistics.ts:1895-1913`, `elevator.ts#gradeDiscountFromPriceCents` |
| M4 | Medium | Two standing authorities: ranking reads raw `counterpartyStanding` at neutral 70, settlement reads `getBuyerStanding` | `logistics.ts#deriveBuyerTerms:355-384`, `buyer-standing.ts#getBuyerStanding` |
| M5 | Medium | `delivery_miss:<buyer>` funds marker has no writer; the advertised settlement-time per-unit miss penalty is always 0 | `buyer-standing.ts:179-186`, `market-system.ts#applyDeliveryWindowMisses:1023-1117` |
| M6 | Medium | Sales observation can be pruned to `undefined`; no assertion protects `saleableLots`/`elevator` | `observe-views-slices.ts#boundSalesSlices:81-92` |
| M7 | Medium | No 365-day scenario exercises this persona's haul→settle loop; economics are not verifiable | `runner/scripted.ts` (no elevator leg for this persona) |
| M8 | Medium | A default `sell_spot` sale never calls `recordBuyerSale`, so repeated spot sales build no buyer reputation | `markets-tool-sell-spot.ts:909-977`, `buyer-standing.ts#recordBuyerSale` |
| M10 | Medium | `nextAvailableDay` in `SLOT_FULL` names days the rolling arena refills to 5,000 booked | `logistics.ts:1350-1364`, `competitor-arena.ts:125-149` |
| L1 | Low | `inspect` is echoed in `ignoredArgs` although it is honoured as a disclosure switch | `logistics.ts:2112, 2143` |
| L2 | Low | `IGNORED_SALE_PRICE_ARGS` omits `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu`; `sell_spot` silently drops them | `markets.ts#IGNORED_SALE_PRICE_ARGS:221-236` |
| L3 | Low | `selectElevatorBuyer`, `binMixingDockageCents`, `elevatorSettlementCents`, `engineBuyerTermsOverrides` are published/dead with no live writer or caller | `elevator.ts:364, 696, 296`; `logistics.ts:324-345` |
| L4 | Low | `settle_elevator` accepts an unknown `dest`, prices at the raw quote and moves standing on a non-existent key | `logistics.ts:1551-1599`, `elevator.ts#destinationRealizedPriceCents` |
| L5 | Low | Partial settlement is one-shot per lot/day; ticket id has no quantity | `elevator.ts#elevatorSettlementTicketId:1215-1235` |
| L6 | Low | `bushelOnlyLotBlock` refuses only flower lots; `assertLotSaleable` does not assert `unit === 'bu'` for other non-bushel lots | `market-sale-paths.ts#bushelOnlyLotBlock:287-308`, `elevator.ts:480-486` |
| L7 | Low | Ranking gross/net cents are not rounded or safe-integer asserted | `elevator.ts:649-650` |
| L8 | Low | `ELEVATOR_QUEUE` notice repeats every Night after the first haul | `market-system.ts:776-791` |
| L9 | Low | `DELIVERY_DEFERRED` returns no `enablingTool` or alternative action | `logistics.ts:1621-1635` |
| L10 | Low | `get_market_standing` publishes only the raw `counterpartyStanding` seam, not the blended score/multipliers settlement uses | `market-channels.ts:448-460`, `buyer-standing.ts#getBuyerStanding` |

Counts: Critical 3 · High 4 · Medium 9 · Low 10 · **Total 26**. (IDs follow the stage documents; H4 and M9 are intentionally unused.)

---

## Critical

### C1 — Booking and haul tools are not callable from the exported schema

- **Evidence class:** source-verified + committed-artifact (dated `docs/reference/tools/logistics.json`).
- **Symptom:** `schedule_delivery` defaults `bushels` to 0 and returns `VALIDATION_ERROR`; `haul_load` defaults `fieldId` to `''` and returns `UNKNOWN_FIELD`. Neither tool can be driven by a schema-conforming provider call, so the booked-haul path is dead.
- **Cause:** `registry.ts#fallbackInputSchema` → `mutationToolArgKeys` (392-413) keeps only keys whose words appear in the tool description. `schedule_delivery`'s description never says "bushel" or "destination"; `haul_load`'s description never says "field" or "destination". The dated shard shows `schedule_delivery.properties` has `deliveryDay`/`slot` but no `bushels`/`dest`, and `haul_load.properties` has `bushels`/`lot_id` but no `fieldId`/`field_id`/`dest`.
- **Exact fix:** give both tools hand-written `inputSchema` objects (or add per-tool entries to `TOOL_ARG_KEYS_BY_NAME` and a `describeArgs` phrase the narrowing recognises) that declare `bushels` (number, >0), `dest`/`destination`, `deliveryDay`, and for `haul_load` `fieldId`/`field_id`, `lotId`/`lot_id`, and optional `machineId`/`operatorId`; keep `additionalProperties: false`.
- **Regression — positive:** a native `schedule_delivery {dest:'coop_contract', bushels:500, deliveryDay:<today>}` returns `OK` with a delivery id; `haul_load {fieldId:'F-001', lotId:<bu lot>, bushels:500, dest:'coop_contract'}` after a covering booking returns `DELIVERY_SCHEDULED`/work-order activation and posts freight once.
- **Regression — negative:** omitting `bushels` or `fieldId` fails at `validateToolArgs` with a named path, not in the handler; an unknown `dest` returns `VALIDATION_ERROR` before state change.

### C2 — `sell_spot` cannot name a lot or request a booked haul

- **Evidence class:** source-verified + committed-artifact (dated `docs/reference/tools/markets.json`).
- **Symptom:** the dated shard's `sell_spot.properties` is `{action, crop, crop_id, dry_run, verb, …crop/moisture-adjacent keys}` — no `lotId`/`lot_id`, `quantity`, `scheduleHaul`/`schedule_haul`, `dest`, or `enforceDelivery`. The handler reads all of those (`markets-tool-sell-spot.ts:144-153, 287-370`).
- **Cause:** same `mutationToolArgKeys` narrowing; the description mentions "crop", "drying", "moisture", "shrink", "spot" but not "lot", "haul", "quantity", "delivery".
- **Exact fix:** hand-write `sellSpotToolEntries`' provider schema (or declare a `sell_spot` entry with those keys and add them to the description) so it admits `lotId`/`lot_id`, `quantity`, `crop`, `scheduleHaul`/`schedule_haul`, `dest`/`destination`, `enforceDelivery`, and `signalRef`; keep price keys in the echoed set.
- **Regression — positive:** `sell_spot {lotId:<bu lot>, quantity:500, scheduleHaul:true, enforceDelivery:true}` with delivery enforcement on returns `DELIVERY_SCHEDULED` and a booking id; without `scheduleHaul` it returns `DELIVERY_REQUIRED` naming `haul_load`.
- **Regression — negative:** an unknown lot id returns `UNKNOWN_LOT` with no cash movement; a caller price key appears in `ignoredArgs`.

### C3 — NPC arena permanently fills the receiving day

- **Evidence class:** source-verified.
- **Symptom:** every day in the rolling 7-day window has `bookedUnits = min(5,000, 1,750+1,000+2,750+500) = 5,000` (`competitor-arena.ts#elevatorSlots:117-124`; catalog shares 35/20/55/10). `schedule_delivery` adds that 5,000 to each destination's own capacity (`logistics.ts:1346-1349`), so `elevator`/`spot_elevator` (5,000), `food_hub` (4,000), `direct_csa` (2,000) are always `SLOT_FULL`. The agent can only book `coop_contract` (≤1,000 bu), `feed_mill` (≤1,000) or `processor` (≤3,000).
- **Exact fix:** model NPC bookings in one receiving authority with a published farm reserve (e.g. `npcBooked = min(capacity − FARM_RECEIVING_RESERVE_BU, seededNpcShare)`), derive per-day occupancy from the seeded arena instead of a constant, and have `competitorQueueBuForDay`, `remainingReceivingBu`, the rank filter and the booking gate all read that one authority.
- **Regression — positive:** on at least one day of a fixed-seed season, `schedule_delivery` to `elevator` and `spot_elevator` succeeds for a modest load and `get_elevator_slots` agrees with the booking gate.
- **Regression — negative:** NPC booked units never exceed `capacity − published farm reserve` on any day; determinism per seed is unchanged; a second truck can route to a receiver with free capacity.

---

## High

### H1 — Reputation applied twice; compliance dropped

- **Symptom:** at score 70 the settlement price multiplier is `1.02` and the terms multiplier `1.04`; the settle path applies both (`1.0608`), while `sell_spot` applies one. `standing.priceMultiplier`/`termsMultiplier` (which include `regulatorComplianceFactor`) are reported in data but never used for cash.
- **Exact fix:** choose one authority — either pass `standing.priceMultiplier` into `settledLotPriceCents` instead of `counterpartyScore` and drop `applyReputationTermsToSettlement`, or keep the score and remove the `reputationPriceMultiplier` call in `market-sale-paths.ts:624-637`. In both cases route the compliance factor into the applied multiplier and make the matrix use the same accessor.
- **Regression — positive:** score 50 → neutral price exactly; score 70 → `round(neutral × singleMultiplier)`; sample-grade and non-sample lots agree; a regulator violation lowers cash once.
- **Regression — negative:** a second settlement multiplier anywhere fails the probe; the reported `reputationTermsMultiplier` equals the applied ratio.

### H2 — Default spot sales bypass delivery enforcement

- **Symptom:** `hasDeliveryInfrastructure` returns false at the `standard` opening (no `state.elevator`, config id lacks "delivery"), so `enforceDelivery = false`, `scheduleHaul` is ignored, and the sale settles from farm storage with no freight, queue, or booking. `market-system.ts#deliveryEnforcementEnabled` returns true for the same config.
- **Exact fix:** delete `hasDeliveryInfrastructure` and delegate to `deliveryEnforcementEnabled(state, input['enforceDelivery'])`; add `scheduleHaul`/`schedule_haul`/`truckId` to the echoed-ignored set when enforcement is off so a suppressed flag is disclosed.
- **Regression — positive:** with enforcement on, `sell_spot` of an undelivered lot returns `DELIVERY_REQUIRED`; `scheduleHaul:true` books via `scheduleHaulBooking` and the cash result includes freight/queue.
- **Regression — negative:** `enforceDelivery:false` cannot opt out of a run-level mandate; a suppressed `scheduleHaul` appears in `ignoredArgs`.

### H3 — Matrix crop/quantity and `dest` modes uncallable

- **Symptom:** `getElevatorMatrix` reads `cropId`/`crop`, `bushels`/`quantityBu` and `dest`/`destination`, but `readToolArgKeys` keeps only `*Id` keys whose base word appears in the description. The dated shard shows only `crop_id`/`lot_id` family keys survive.
- **Exact fix:** hand-write the matrix schema with `lot_id`/`crop_id`/`product_id`, `quantityBu`/`quantity_bu`/`bushels`, `dest`/`destination`, `moisturePct`, and paging/id keys; expand dispatch validation with the same aliases.
- **Regression — positive:** `get_elevator_matrix {crop_id:'corn', quantity_bu:1000, dest:'coop_contract'}` returns a ranked matrix with that destination's capacity and ticket lines.
- **Regression — negative:** an unknown `dest` returns `VALIDATION_ERROR` with the available buyer list; a non-positive quantity returns a named path.

### H5 — Capacity truth split between matrix and booking gate

- **Symptom:** `remainingReceivingBu` and `rankHaulDestinations`' eligibility filter subtract only farm bookings; `schedule_delivery` and `scheduleHaulBooking` also subtract `competitorQueueBuForDay`. The matrix can rank a buyer that is full at booking.
- **Exact fix:** one receiving authority (see C3) used by `remainingReceivingBu`, `receivingDestinationCapacities`, `rankHaulDestinations` and both booking gates; publish the NPC component in the matrix payload.
- **Regression — positive:** for a fixed day/lot, every destination listed with `remainingCapacityBu >= quantity` books successfully.
- **Regression — negative:** a full destination is absent from the ranked list (or flagged `unbookable`) and the matrix's remaining capacity matches the gate exactly.

---

## Medium

### M1 — Settlement receipts lost on the next haul
- **Fix:** in `crop-haul.ts#applyHaulWorkOrder`, spread the prior seam: `elevator: { ...(state.elevator ?? {}), tickets: (state.elevator?.tickets ?? 0) + 1 }`.
- **Positive regression:** haul → settle → haul → echo the first receipt id still returns `ALREADY_SETTLED` with no cash change.
- **Negative regression:** the elevator invariant accepts a bounded, duplicate-free settlement history across two hauls.

### M2 — Drying rate mismatch
- **Fix:** at `logistics.ts:1658`, pass the catalog midpoint (as `rankHaulDestinations` at 463-467 and `sell_spot` at 548-555 do) instead of literal `8`; delete the hardcode.
- **Positive regression:** settle drying equals `elevatorDryingFeeCents(qty, moisture, gate, (min+max)/2)` and matches `sell_spot` for the same lot.
- **Negative regression:** changing the catalog drying band moves both tickets identically.

### M3 — Grade line is a residual plug
- **Fix:** set `gradeHaircutCents = canonicalGradeHaircutCents` from `gradeDiscountFromPriceCents` and add an explicit `reputation/book-value bridge` line for the remaining difference so the sum still reconciles.
- **Positive regression:** the printed grade line equals the published helper whenever a grade is shown.
- **Negative regression:** when book value binds, a separate named line carries the difference and net still equals posted cash.

### M4 — Two standing authorities
- **Fix:** have `deriveBuyerTerms` and `rankHaulDestinations` call `getBuyerStanding` and use its blended score/multipliers; delete `engineBuyerTermsOverrides` (no writer) or give it a real writer.
- **Positive regression:** matrix basis/premium and realized price move exactly with a reputation or delivery-miss change that settlement also applies.
- **Negative regression:** no module reads `marketSalePaths.counterpartyStanding` directly for pricing.

### M5 — Delivery-miss funds marker has no writer
- **Fix:** either write `delivery_miss:<buyer> = missed bushels` in `applyDeliveryWindowMisses` and charge it once at settlement, or delete the read in `getBuyerStanding`, the `settledLotPriceCents` penalty argument, and the clears in `logistics.ts:2043-2045`/`community.ts:664`.
- **Positive regression:** a missed window produces exactly one 8c/bu hit (Night or settlement, documented which).
- **Negative regression:** a clean delivery never produces a miss penalty line.

### M6 — Sales observation can be pruned away
- **Fix:** in `boundSalesSlices`, never delete `saleableLots`/`elevator`; shrink row payloads instead, and assert the result is defined whenever the opening inventory has a saleable lot.
- **Positive regression:** a default run's `observation.sales.saleableLots` exists with moisture/dockage/standing flags.
- **Negative regression:** with a large inventory only low-priority slices drop; the observation still validates.

### M7 — No persona-specific 365-day evidence
- **Fix:** add a scripted season leg that books, hauls and settles at least two lots through the public tools and records cash, inventory, reputation and NAV in `ScriptedRunResult`.
- **Positive regression:** a fixed-seed season reaches terminal state with ≥2 haul→settle cycles and reconciled cash.
- **Negative regression:** a rejected booking or missed window leaves cash and inventory unchanged and emits an actionable code.

### M8 — Spot sales build no reputation
- **Fix:** call `recordBuyerSale` on the resolved buyer in `sell_spot`'s success path (same key as `getBuyerStanding`), gated to avoid double-writing with `settle_elevator`.
- **Positive regression:** repeated `sell_spot` sales raise the buyer score and lower/raise the next quote once.
- **Negative regression:** an ungranted or rejected sale does not change reputation.

### M10 — Mirage `nextAvailableDay`
- **Fix:** project the rolling arena forward in `schedule_delivery`'s search using the same deterministic refresh as `advanceCompetitorArenaState`, and reserve a farm share (C3).
- **Positive regression:** the reported `nextAvailableDay` books successfully.
- **Negative regression:** no slot record implies no availability claim.

---

## Low

### L1 — `inspect` echoed although honoured
- **Fix:** remove `inspect` from `ignoredArgs` at `logistics.ts:2112`; keep it as the disclosure switch at 2143.
- **Positive regression:** `inspect:true` returns defect detail and an empty `ignoredArgs`.
- **Negative regression:** `inspect:false` hides detail but still runs incoming inspection.

### L2 — Silent caller-price drop
- **Fix:** add `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` to `IGNORED_SALE_PRICE_ARGS` (`markets.ts:221-236`).
- **Positive regression:** passing each key to `sell_spot` echoes it in `ignoredArgs` with unchanged cash.
- **Negative regression:** no caller price key is silently accepted.

### L3 — Dead published helpers
- **Fix:** wire `selectElevatorBuyer` into `rankHaulDestinations`' return path, wire `binMixingDockageCents` into `buildSettlementTicket` as a reconciled line, remove the numeric `elevatorSettlementCents` overload from the public barrel or make it delegate to the ticket, and delete `engineBuyerTermsOverrides` or give it a writer.
- **Positive regression:** every export of the engine-markets facet has either a live caller or an `advisory-no-caller` authority-map entry.
- **Negative regression:** no published settlement helper has zero callers without an advisory label.

### L4 — Unknown `dest` accepted at settlement
- **Fix:** resolve `dest` against `ranked` (or `ranked[0]`) as `get_elevator_matrix` does; return `VALIDATION_ERROR` with the available list otherwise.
- **Positive regression:** a valid buyer id settles at its ranked realized price.
- **Negative regression:** an unknown id moves no cash and records no standing.

### L5 — Partial settlement one-shot per day
- **Fix:** include the settled quantity or a persisted per-lot settlement sequence in `elevatorSettlementTicketId` while keeping an exact retry idempotent.
- **Positive regression:** two 400 bu settlements of a 1,000 bu lot both post with two receipts.
- **Negative regression:** an exact retry of the first call returns `ALREADY_SETTLED`.

### L6 — Non-bushel lots not uniformly gated
- **Fix:** make `bushelOnlyLotBlock` (or a shared `unitSaleBlock`) refuse any lot whose `unit !== 'bu'` except the published oilseed lb→bu conversion, and have `assertLotSaleable` return that block.
- **Positive regression:** a kg hay lot returns `NON_BUSHEL_LOT` with zero cash at every grain outlet.
- **Negative regression:** a genuine bu grain lot and a pound-quoted oilseed lot settle unchanged.

### L7 — Fractional cents in ranking
- **Fix:** round `grossRevenueCents`, `basisCents`, `premiumCents` and `netRevenueCents` in `elevatorBuyerAlternatives` and assert safe integers.
- **Positive regression:** all offer money fields are integers for a fractional quantity.
- **Negative regression:** an unsafe/negative line throws before sorting.

### L8 — Stale `ELEVATOR_QUEUE` notice
- **Fix:** gate the notice on live scheduled deliveries or a positive NPC backlog, not lifetime `elevator.tickets`; key one notice per queue episode.
- **Positive regression:** a live queue produces one notice.
- **Negative regression:** a quiet night after a past haul emits no `ELEVATOR_QUEUE`.

### L9 — `DELIVERY_DEFERRED` has no recovery hint
- **Fix:** add `enablingTool` (`schedule_delivery` for a later day or `manage_storage` to hold the lot) and the deferred bushels to the refusal payload.
- **Positive regression:** the agent can book the deferred quantity on the next available day.
- **Negative regression:** an empty queue never returns `DELIVERY_DEFERRED`.

### L10 — Standing readout omits the applied multipliers
- **Fix:** have `get_market_standing` spread `getBuyerStanding(state, id)` per buyer (score, band, priceMultiplier, termsMultiplier, deliveryMissPenaltyCents) beside the raw seam, using the same authority as settlement.
- **Positive regression:** the price/terms multiplier shown in the read equals the ratio applied to the next settlement for that buyer.
- **Negative regression:** a blacklisted buyer is flagged with the same cause in both the read and the sale gate.

---

## Resolved since prior audit

Derived from the prompt's post-remediation notes and prior `agent-sales-readiness-v2` elevator reports, then re-checked against current source:

- **V30-01 — reputation-priced settlement live:** market outlets now settle through the state-derived `getBuyerStanding`/`settledLotPriceCents` accessor rather than a caller score. **Implemented**, but H1 (double application, compliance dropped) and M4 (ranking seam) remain.
- **V30-02 — ranked destination matrix exposed:** `getElevatorMatrix` now returns `destinations[]` with per-buyer net revenue, dockage, drying, freight, queue and capacity. **Implemented**; the input form of the tool is still narrowed (H3).
- **Prior F2 (one-cent ticket reconciliation mismatch):** current `settle_elevator` computes the grade line as a bridge from the same rounded gross/shrink values cash uses (`logistics.ts:1904-1913`), and `settlementCashReconciliation` fails closed on variance. **Resolved** (but see M3 for the line's meaning).
- **Prior F7 (`sell_spot` silently drops caller prices):** caller price/basis/premium are still not authoritative; `settle_elevator` echoes them (`logistics.ts:2108-2112`). The `sell_spot` echo gap remains (L2).
- **Prior F10/F11 (non-bushel lots at the elevator):** `haul_load` refuses non-`bu` lots (`logistics.ts:970-980`) and `store_grain` refuses them (`storage.ts:1180`); a flower lot is refused by `bushelOnlyLotBlock`. Public reachability of a kg lot at the elevator is no longer demonstrated; the shared gate's flower-only scope remains (L6).
- **Prior F13 (two buyer-standing formulas):** settlement now uses `getBuyerStanding`; ranking still uses the raw seam (M4). **Partially resolved**.
- **Prior F14 (dead `buyerTermsOverrides`):** still a single reader with no writer (L3). **Not resolved**.
- **Prior F15 (`selectElevatorBuyer` no caller):** still exported with no caller (L3). **Not resolved**.
- **Prior F16/F17 (queue idle notice-only / two queue models):** `settle_elevator` now posts queue idle (`logistics.ts:1966-1985`) and `unifiedQueueIdleCostCents` is shared, but `occupancyShare` in ranking and `competitorQueueBuForDay` in booking remain distinct models (H5). **Partially resolved**.
