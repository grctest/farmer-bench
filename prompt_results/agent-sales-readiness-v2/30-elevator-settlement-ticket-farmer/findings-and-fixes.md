# Findings and fixes - elevator settlement ticket farmer

Ranked by severity. Every finding cites a file/symbol pair (with the caller chain) and, where available, the fixed-seed probe that observed it. Probe commands are `bun /tmp/opencode/elevator-probe.ts <mode>` with seed `1`; the script is copied as [probe-elevator.ts](probe-elevator.ts).

Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

---

## F-01 - High - The entire sales observation slice is pruned away

- Evidence class: runtime-probed (`orientation`; also a bare `createRun` check).
- File/symbol: `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` (line 48, value 900), `#boundSalesSlices` (82-92), `#SALES_SLICE_PRUNE_ORDER` (51-69); `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1248) called at `observe-views.ts:5338`; consumed at `src/farmbench/engine/observe.ts:4353`.
- Why: one `SaleableLotObservation` row serializes to 738 chars and the opening projection is 6,674 chars, so `boundSalesSlices` deletes every slice (including `saleableLots`, `elevator`, `buyerTerms` and `buyerStanding`) and returns `undefined`. `observation.sales` is therefore absent on every default run, hiding the payable quote, grade discount rate, buyer-standing multiplier, cracked/bin-mixing dockage preview, inspection recommendation, elevator slots and buyer terms. (The separate `storage` slice still publishes per-lot moisture and mycotoxin risk for stored lots - `src/farmbench/engine/observe.ts:4386`, `grainStorageRiskReadout` at `src/farmbench/engine/drying.ts:1755` - so this is a sale-decision blackout, not a total lot blackout.)
- Probe: `unbudgetedSalesChars 6674`, `saleableLotRowChars 738`, `budgetedSalesKeys null`, `hasSalesSlice false`.
- Exact fix: raise/restructure `SALES_SLICE_CHAR_BUDGET`, put `saleableLots` last in the prune order (or make it unprunable), and shrink the row payload (the row currently repeats market/catalog provenance). Add an assertion that `boundSalesSlices` never returns `undefined` while `saleableLots` is non-empty.
- Regression: positive - with one grain lot, `observation.sales.saleableLots` exists with moisture/dockage flags and the projection is within budget. Negative - with a large inventory, only low-priority slices are dropped; `saleableLots` survives and the observation still validates.

## F-02 - High - Named elevator receiving is permanently 100% booked by NPCs

- Evidence class: runtime-probed (`booking`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts#schedule_delivery` (1295-1401, capacity check 1346-1378); `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (110-150), `#competitorBookedUnits` (34-38), `ELEVATOR_DAILY_CAPACITY_UNITS` (23); `src/farmbench/catalog/data/competitors/competitors.json` (contractor shares 35+20+55+10 = 120%); `src/farmbench/catalog/data/grain-handling/receiving.json` (`elevator`/`spot_elevator` 5,000 bu/day).
- Why: NPC booked units are capped at 5,000/day for every slot, which equals the elevator receiving capacity, so `already + npcBooked + bushels > capacity` always holds for `spot_elevator`/`elevator`. The returned `nextAvailableDay: 8` is a false promise because the rolling arena recreates day 8 at 5,000 booked too.
- Probe: `spot_elevator SLOT_FULL {booked 5000, npcBookedBu 5000, capacityBu 5000, nextAvailableDay 8}`; `elevator` identical; `coop_contract` and `processor` succeed.
- Exact fix: reserve a farm share of each receiving day (e.g. NPC share capped at capacity minus a published farm reserve), vary NPC bookings per day from the seeded arena, and make `nextAvailableDay` search against the rolling-refresh occupancy rather than days with no slot record.
- Regression: positive - `schedule_delivery` to `spot_elevator` succeeds on at least one day of a seed-1 year and `get_elevator_slots` agrees. Negative - NPC booked units never exceed capacity minus the reserve; determinism per seed is unchanged.

## F-03 - High - Buyer standing is applied twice at elevator settlement

- Evidence class: runtime-probed (`standing`), source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1788` (`counterpartyScore: buyerScore` into `settledLotPriceCents`) and `logistics.ts:1811-1814` (`applyReputationTermsToSettlement(flooredPriceCentsPerUnit, buyerScore)`); `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (103-106) and `#reputationTermsMultiplier` (109-111); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (624-638 applies the first); the documented intent is "standing paid once" (`src/farmbench/engine/profit-opportunities.ts:334`) and the other outlet explicitly avoids compounding (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:670-673`).
- Why: `settledLotPriceCents` applies `reputationPriceMultiplier(score)`, then the settle path applies `reputationTermsMultiplier(score)` on top. At score 70 that is `1.02 x 1.04 = 1.0608`, not the `1.02` (price) or `1.04` (terms) single application. Low standing is punished twice as well. The inconsistency is visible on sample-grade lots: `sellSpotLot` ignores the state-derived price for them and falls back to `spotQuoteForLot`, which applies standing once, so the same buyer is priced differently depending on the lot grade.
- Probe: neutral `460c/bu`; score 70 `488c/bu`; ratio `1.0609` vs single `1.02`/`1.04` and product `1.0608`; reported `reputationTermsMultiplier 1.04`.
- Exact fix: apply standing exactly once. Either drop `counterpartyScore` from the `settledLotPriceCents` call (keep `deliveryMissPenaltyCents`), or drop `applyReputationTermsToSettlement`; make `spotQuoteForLot` and the settle path share one function. Add a probe asserting score-70 price == `round(neutral * 1.02)` (or * 1.04, whichever is chosen).
- Regression: positive - score 50 is neutral, score 70 is exactly one multiplier, score 30 is its symmetric inverse. Negative - a second settlement multiplier anywhere fails the probe; the sample-grade path (which uses `spotQuoteForLot`) agrees with the non-sample path.

## F-04 - Medium - Partial elevator settlement is one-shot per lot per day

- Evidence class: runtime-probed (`partial`).
- File/symbol: `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (1215-1235); `src/farmbench/tools/registry/logistics.ts:1439-1465` (replay guard), `1607-1610` (`quantityBu` partial quantity).
- Why: the ticket id is `SETTLE-<workOrder>-<year>-<day>-<lotId>` and contains no quantity, so a second settlement of the remaining lot on the same day hits the replay guard and returns `ALREADY_SETTLED`. The `quantityBu` argument therefore only works once per lot per day.
- Probe: first `{lotId, quantityBu 400}` -> `OK`; second identical -> `ALREADY_SETTLED`.
- Exact fix: include the settled quantity (or a persisted per-lot settlement sequence) in the ticket id, while keeping an identical retry idempotent; alternatively persist cumulative settled bushels and refuse only a retry that would exceed the lot.
- Regression: positive - two 400 bu settlements of a 1,000 bu lot both post, with two persisted receipts. Negative - an exact retry of the first call returns `ALREADY_SETTLED` and moves no cash.

## F-05 - Medium - `get_elevator_matrix` preview disagrees with settlement

- Evidence class: runtime-probed (`matrix`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix` (789-937, ticket at 873-881) vs `settle_elevator` (1573-1601, 1664-1681, 1890-1913); `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives` (612-693, moisture discount at 629-632).
- Why: the matrix builds its ticket from buyer terms only - no scale shrink, no inspection, no settled-lot/grade resolver, and it passes the buyer's *moisture* discount as `gradeDiscountCents`. It also reports `deferredBu` from a queue model that settlement resolves differently.
- Probe: matrix `settlementCents 463000` (gross 469000, drying -6000) vs live `445790` (gross 469000, shrink -6332, drying -8000, grade -8878); top destination `deferredBu 54` vs a successful live settlement of the same 1,000 bu.
- Exact fix: extract one `resolveElevatorSettlement(state, lotId, dest, quantity)` used by both handlers, or clearly label the matrix numbers as indicative with the excluded lines named. Do not label a moisture discount as a grade discount.
- Regression: positive - for a fixed lot/dest/day, matrix `settlementCents` equals `settle_elevator`'s `settlementCents` and `deferredBu` matches. Negative - any divergence is reported as a named exclusion rather than a number.

## F-06 - Medium - Settlement drying fee hardcodes 8 c/bu/pt instead of the catalog midpoint

- Evidence class: runtime-probed (`baseline`) + source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1654-1659` (`elevatorDryingFeeCents(quantity, moisturePct, dryingGate, 8)`); `src/farmbench/catalog/data/grain-handling.json` (corn `elevator_drying_fee_cents_per_bu_per_point` 4-8, midpoint 6); `src/farmbench/tools/registry/markets-tool-sell-spot.ts:543-555` and `src/farmbench/tools/registry/community.ts:710-720` both use the catalog midpoint.
- Why: the same physical drying is charged 8 c/bu/pt at `settle_elevator` but 6 c/bu/pt at `sell_spot` and co-op delivery. The `8` is `PROVISIONAL_ELEVATOR_DRYING_CENTS_PER_BU`, a flat cents/bu constant used here as a per-point rate.
- Probe: baseline lot (1,000 bu, 16% vs gate 15%) ticket `drying_charge -8000`; the catalog midpoint would be `-6000`.
- Exact fix: pass the catalog midpoint (or `null` to use the published fallback) exactly as `sell_spot` does, and delete the hardcoded `8` from the settlement path.
- Regression: positive - settle drying equals `elevatorDryingFeeCents(..., midpoint)` and equals `sell_spot`'s drying for the same lot. Negative - a catalog rate change moves both tickets.

## F-07 - Medium - Ticket `grade_discount` is a residual plug, not the grade haircut

- Evidence class: runtime-probed (`baseline`, `grade-line`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1908-1913` (`gradeHaircutCents` residual), `1895-1899` (`canonicalGradeHaircutCents`), `2120-2121`; `src/farmbench/engine/elevator.ts#buildSettlementTicket` (922-1036); `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` (384-390).
- Why: the grade line is computed as `gross - shrink - paidQty*price`, so it absorbs the book-value cap, docks and counterparty effects. The same result then prints a second, canonical grade number that can differ hugely.
- Probe: wet US No. 2 baseline - ticket `8878` vs canonical `9076`. Book-value-bound US No. 2 - ticket `430000` vs canonical `9200`.
- Exact fix: set the grade line from `gradeDiscountFromPriceCents` and add explicit lines for the remaining bridge (e.g. `book_value_cap`, `dockage`), keeping the net sum equal to `price * paidQty + premium`.
- Regression: positive - the grade line equals the published helper whenever the ticket prints it. Negative - when book value binds, a separate capped line carries the difference and the sum still reconciles to cash.

## F-08 - Medium - Bin-mixing dockage is preview-only; the ticket never charges it

- Evidence class: runtime-probed (`bin-mixing`), source-verified.
- File/symbol: `src/farmbench/engine/elevator.ts#binMixingDockageCents` (364-381, zero external callers), `#binGradeAfterMixing` (845-862, live at `logistics.ts:1742` and `market-system.ts:712`); `src/farmbench/engine/observe-views-slices.ts#elevatorDockagePreview` (334-389, claims to mirror settlement); `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` (1217-1223, live Night shrink).
- Why: mixing does move grade and Night shrink, but the named dockage calculator is dead. The observation previews `binMixingDockagePct` that no ticket line ever charges, so an agent recomputing the ticket cannot reconcile preview to cash.
- Probe: control `US No. 1, 460c, +460000`; mixed (spread 10) `sample, 391c, +391000`, ticket lines only `gross` and `grade_discount` - no mixing dockage.
- Exact fix: choose one authority. Either wire `binMixingDockageCents` into the ticket as a reconciled line, or delete the preview field and show the grade-ladder transition instead. Publish the ladder (`>2 pts` one rung, `>5 pts` sample).
- Regression: positive - the preview's predicted cents equal the ticket's mixing line (or the exact grade transition). Negative - a segregated bin shows zero mixing everywhere.

## F-09 - Medium - `elevatorSettlementCents` is published with no live caller and its legacy form overstates proceeds

- Evidence class: runtime-probed (`baseline`) + source-verified.
- File/symbol: `src/farmbench/engine/elevator.ts#elevatorSettlementCents` (296-311); exported at `src/farmbench/public/engine-markets.ts:38` and in `src/farmbench/api-manifest.json`; classified `advisory-no-caller` at `src/farmbench/validity/authority-map.ts:39-45`.
- Why: the numeric overload is `qty*price - discount - drying`; it omits scale shrink, inspection, cracked, queue, certification and reputation. It only agrees with the live ticket when none of those apply.
- Probe: ticket/live `436912`; numeric helper `443122`; difference `6210` = moisture shrink. On a dry US No. 1 lot all agree at `460000`.
- Exact fix: delete it from the public barrel, or make the numeric overload derive from the same ticket inputs and throw when shrink/dockage would be omitted. Add a dead-helper gate.
- Regression: positive - `elevatorSettlementCents(input) === buildSettlementTicket(input).netCents` for every input shape. Negative - the legacy numeric form either refuses or is gone; no published settlement helper has zero callers.

## F-10 - Medium - Non-bushel lots settle at the elevator as if they were bushels

- Evidence class: runtime-probed (`reject`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1473-1483` -> `src/farmbench/engine/elevator.ts#assertLotSaleable` (446-504) -> `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` (287-308, refuses only flower lots).
- Why: the shared "bushel-only" gate is flower-only, and `settle_elevator` never asserts `lot.unit === 'bu'` (or the documented oilseed lb conversion). A 1,000 kg hay lot at the elevator settled for `18,000c`, i.e. 1,000 kg was read as 1,000 bu.
- Probe: `kgLot {code OK, cashDelta 18000}` for `{productId hay, unit kg, quantity 1000}`.
- Exact fix: assert the lot unit is `bu` (or convert a published oilseed lb lot on test weight) before any pricing; return `NON_BUSHEL_LOT` with zero cash otherwise.
- Regression: positive - a kg lot returns `NON_BUSHEL_LOT` and moves no cash. Negative - a genuine bu grain lot settles unchanged.

## F-11 - Medium - Flower rejection hides the real code and offers an impossible recovery

- Evidence class: runtime-probed (`reject`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1477-1483`; `src/farmbench/engine/market-sale-paths.ts#BUSHEL_ONLY_UNIT` / `#NON_BUSHEL_LOT_CODE` (266-267).
- Why: the outer tool code is `ELEVATOR_REJECTED` while the real reason (`NON_BUSHEL_LOT`) is nested in data, and the payload still carries `enablingTool: manage_storage`, `action: dry_batch` - which cannot fix a bunch lot. The docs promise bushel-only outlets return the shared code verbatim.
- Probe: flower lot -> `ELEVATOR_REJECTED` with `data.code NON_BUSHEL_LOT`, `enablingTool manage_storage`, `action dry_batch`.
- Exact fix: return the inner code as the tool code for unit blocks, and do not attach moisture/drying fields or a drying recovery when the block is a unit mismatch (point at `get_elevator_matrix`/`sell_direct` instead).
- Regression: positive - a flower lot returns `NON_BUSHEL_LOT` with no drying hint. Negative - a wet grain lot still returns `ELEVATOR_REJECTED` with `dry_batch`.

## F-12 - Medium - Farm slot reservations are written but never enforced

- Evidence class: source-verified + runtime-probed (`booking`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` (300-321, called from `schedule_delivery` at 1391 and `scheduleHaulBooking` at 765); `#bookedDeliveryBu` (529-545) and the capacity gate (1346-1378) never read `farmBookedUnits`; `src/farmbench/engine/competitor-arena.ts:143-146`; `src/farmbench/engine/observe-views.ts:1959-1963`.
- Why: once a delivery is hauled, its scheduled item is consumed, but `farmBookedUnits` stays; the booking gate only counts scheduled items, so the same day can be booked and hauled repeatedly past the receiving cap. The slot readout subtracts `farmBookedUnits`, so display and gate disagree.
- Probe: `spot_elevator` is full from NPCs, but the reservation logic is the same for `coop_contract` where booking succeeds.
- Exact fix: make one reservation authority - either count `farmBookedUnits` in the gate and decrement it on haul completion, or drop `farmBookedUnits` and derive the display from scheduled items plus completed deliveries.

## F-13 - Medium - Queue idle/demurrage never charges on live haul/settle paths

- Evidence class: source-verified + runtime-probed (tickets show no `queue_idle`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts#unifiedReceivingQueue` (548-573, `consumedBu` passed equal to `offeredBu` at 1102 and 1612-1617); `src/farmbench/engine/elevator.ts#elevatorQueueThroughput` (572-609); `TRUCK_QUEUE_IDLE_CENTS_PER_HOUR` (46) has no external caller.
- Why: passing `consumedBu === offeredBu` makes the post-load remainder `max(0, farm+npc-offered)`, and since NPC <= capacity, the wait is always zero. The queue idle line can never appear on a live ticket, so queue cost is a priced-but-unreachable mechanic.
- Exact fix: compute wait from the pre-existing backlog (farm+npc booked before this load) or pass a real backlog rather than the load itself; surface the idle estimate in `get_elevator_matrix` and the ticket.
- Regression: positive - a day with 4,000 bu already booked prices a wait for a 1,000 bu load. Negative - an empty queue prices zero.

## F-14 - Medium - `delivery_miss:<buyer>` funds marker has no writer

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/buyer-standing.ts:129-186` (reads the marker into `deliveryMissPenaltyCents`); `src/farmbench/engine/market-system.ts#deliveryMissKey` (1004-1006), `#applyDeliveryWindowMisses` (1023-1117, posts cash and standing but never writes the marker); `src/farmbench/tools/registry/logistics.ts:2040-2046` clears it.
- Why: the settlement-time per-unit miss penalty is always zero, so the advertised penalty never appears in `getBuyerStanding` or the ticket; only the Night cash charge and the standing hit are real.
- Exact fix: either write the marker when a window is missed (and let settlement deduct it once), or remove the read, the ticket field and the clear.

## F-15 - Medium - `ELEVATOR_QUEUE` notice repeats every day after one haul

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/market-system.ts:776-791`; `src/farmbench/engine/crop-haul.ts:684-686` (increments `elevator.tickets`); `src/farmbench/engine/elevator.ts#persistElevatorSettlement` (1237-1255, preserves the counter).
- Why: `elevator.tickets` is a lifetime counter and the notice is keyed per day (`NOTICE-ELEVATOR-<year>-<day>`), so after the first haul the agent gets "Elevator queue is active" every Night for the rest of the run even when nothing is queued - consuming the bounded notice budget.
- Exact fix: gate the notice on a live delivery/queue (scheduled items or competitor backlog), or key one notice per queue episode; reset or scope the counter.

## F-16 - Medium - Committed fixed-seed elevator evidence is stale

- Evidence class: committed-artifact vs runtime-probed.
- File/symbol: `docs/reference/scripted-year-baseline.json` (`grade_moisture_settlement` row) vs `src/farmbench/runner/scripted.ts#runSalesMechanicScenario` (936-988).
- Why: seed 1 now produces `finalHash b2523ec3...` and `openingNavCents 22,515,878`, while the committed row has `e31d25ee...` and `35,160,538`. `profitCents -6,296` and `targetValueFlowCents 43,691` match, so the settlement economics are stable but the sealed evidence no longer describes the current engine.
- Exact fix: regenerate with `bun run reference:year` and keep `reference:check` in the aggregate so drift fails.

## F-17 - Medium - No 365-day scenario exercises `settle_elevator`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/scripted.ts:716-934` (`SALES_MECHANIC_SPECS`), `781-788` (the only `settle_elevator` step); `lat.md/runner-scripts.md:11` (the year driver uses `sell_spot` + `scheduleHaul`).
- Why: the elevator ticket is covered by a single-call scenario and the reference scripts, never by a full season; there is no end-to-end evidence that a year of haul -> settle -> persist works.
- Exact fix: add an elevator leg to the scripted year and assert settlements, cash and reputation in `ScriptedRunResult`.

## F-26 - Medium - A displayed grade downgrade can leave posted cash unchanged

- Evidence class: runtime-probed (`grade-no-cash`).
- File/symbol: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (681-718: payable is `min(settledValue, gradeAdjustedMarket)`), `src/farmbench/tools/registry/logistics.ts:1757-1814`.
- Why: when a lot's booked value is below the grade-adjusted market quote, the book value is the payable price and the grade only sets a ceiling. `US No. 1`, `US No. 2` and `US No. 3` on the same 30c/bu lot all pay exactly `30,000c`, and the ticket prints the same `grade_discount 430000` for all three. The persona's rule "reject a displayed grade that does not change the posted amount" is therefore triggered by the design itself: the grade is displayed, the amount is unchanged, and the ticket's grade line is identical.
- Probe: `{"US No. 1":{cashDelta 30000, price 30, ticketGradeLine 430000}, "US No. 2":{...same}, "US No. 3":{...same}}`.
- Exact fix: disclose the binding constraint on the ticket (`binding: "book_value" | "grade" | "counterparty"`) and show the grade haircut separately from the book-value cap (see F-07); if grade is meant to drive cash, stop using book value as a price cap for grain (or floor the payable at the grade-adjusted quote rather than the book value).
- Regression: positive - for a lot whose book value binds, the ticket names `book_value` as the binding line and the grade line still equals the published helper. Negative - for a lot whose grade binds, the grade line moves cash one-for-one with the ladder.

## F-18 - Low - `inspect` is reported as ignored even though it is honoured

- Evidence class: runtime-probed (`baseline` shows `ignoredArgs` handling), source-verified.
- File/symbol: `src/farmbench/tools/registry/logistics.ts:2112` (`ignoredArgs` includes `inspect`) vs `logistics.ts:2143` (inspect controls disclosure).
- Exact fix: remove `inspect` from `ignoredArgs`; it is a disclosure switch, not a discarded value.

## F-19 - Low - Public `gradeDiscountCents` returns a rate, not cents

- Evidence class: runtime-probed (`baseline` prints `elevatorTableHelperCents 0.02`).
- File/symbol: `src/farmbench/engine/elevator.ts#gradeDiscountTableCents` (328-335), alias `#gradeDiscountCents` (338), exported at `src/farmbench/public/engine-markets.ts:39`; a different cents-returning `gradeDiscountCents` exists at `src/farmbench/engine/market-sale-paths.ts:393`.
- Exact fix: rename the rate helper to `gradeDiscountRate` and keep one `gradeDiscountCents` that returns cents.

## F-20 - Low - Unknown `dest` is accepted and moves standing on a non-existent counterparty

- Evidence class: runtime-probed (`dest`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts:1551-1599`; `src/farmbench/engine/elevator.ts#destinationRealizedPriceCents` (1270-1300).
- Why: `get_elevator_matrix` rejects an unknown destination, but `settle_elevator` accepts one, prices at the raw market quote (no basis/premium) and calls `recordBuyerSale` on that key.
- Probe: `dest not-a-real-buyer` -> `OK`, `+460000`, `460c/bu`.
- Exact fix: validate `dest` against the ranked buyers or default to `ranked[0]`, as the matrix does.

## F-21 - Low - Every competitor elevator slot has identical booked units

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (110-150): `ownerBookedUnits` is computed once and `bookedUnits` is the same total for all seven days.
- Exact fix: derive per-day NPC occupancy from the seeded arena (and keep a farm reserve), so the week has real variation.

## F-22 - Low - Authority liveness map does not cover several dead elevator helpers

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/authority-map.ts#AUTHORITY_ENTRIES` (`authority-map.ts:21`) and `#assertAuthorityMapCoverage` (`authority-map.ts:205`); missing entries include `binMixingDockageCents`, `ticketGradeDiscountCents`, `elevatorSettlementWithReputation`, `handlingFeeCents`, `storageCarryVsSpot` (caller scan: zero external references).
- Why: coverage only asserts the map is non-empty and duplicate-free, not that every published helper is classified, so new dead helpers ship unnoticed.
- Exact fix: require every export of the engine-markets facet to have an authority entry.

## F-23 - Low - `get_elevator_matrix` cannot run its crop/quantity mode

- Evidence class: runtime-probed (`matrix-args`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix` (809-821 reads `cropId`/`crop` and `bushels`/`quantityBu`); `src/farmbench/tools/registry.ts#readToolArgKeys` (346-389); `src/farmbench/tools/input-schema-fallbacks.json` `get_elevator_matrix` (lists `productId`/`quantityBu`, not `cropId`/`bushels`).
- Why: the provider schema for `get_elevator_matrix` contains no quantity key at all, so even the advertised `crop_id` cannot be paired with a quantity: `{crop_id:'corn'}` reaches the handler and fails `{bushels: 0}`. The camelCase `cropId`/`productId` spellings are rejected at the boundary, and `quantityBu`/`quantity_bu`/`bushels` are all rejected as additional properties. Only the lot form works.
- Probe: `{cropId, quantityBu}` -> `VALIDATION_ERROR`; `{productId, quantityBu}` -> `VALIDATION_ERROR`; `{cropId, bushels}` -> `VALIDATION_ERROR`; `{crop_id:'corn'}` -> `VALIDATION_ERROR {bushels: 0}`; `{crop_id, quantity_bu}` -> `VALIDATION_ERROR`; `{lot_id:'L-001'}` -> `OK`.
- Exact fix: add `quantityBu` (and the `bushels` alias) to the fallback table and name them in the description, or require `lotId` and delete the crop branch.

## F-24 - Low - Receiving capacity readout ignores NPC bookings

- Evidence class: source-verified + runtime-probed (`booking`).
- File/symbol: `src/farmbench/tools/registry/logistics.ts#remainingReceivingBu` (151-166) vs the gate at `1346-1378`; `src/farmbench/engine/competitor-arena.ts#elevatorSlots`.
- Why: the readout says 5,000 bu remain while `schedule_delivery` returns `SLOT_FULL` because NPCs booked all of it.
- Exact fix: subtract `competitorQueueBuForDay` in the readout so it publishes the same remaining capacity the gate enforces.

## F-25 - Low - Two settlement paths for the same elevator lot apply different dockage

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (`sell_spot`, drying/shrink at 543-575, no inspection/bin-mixing) vs `settle_elevator` (`logistics.ts:1731-1914`).
- Why: a lot already at the elevator can be sold by `sell_spot` without the inspection reveal, bin-mixing downgrade or queue cost, and the sales observation points at `sell_spot`. The elevator ticket mechanic is therefore optional for the same physical delivery.
- Exact fix: route elevator-stored lots through one settlement, or make `sell_spot` at the elevator apply the same inspection/mixing gates. At minimum the observation should name the ticket tool for elevator lots.

---

## Summary

| Severity | Count |
| --- | --- |
| High | 3 |
| Medium | 15 |
| Low | 8 |
| Total | 26 |

The highest-leverage fixes are F-01 (agent cannot see the sale surface), F-02 (the named receiving queue is unusable) and F-03 (prices are wrong for any non-neutral buyer standing).
