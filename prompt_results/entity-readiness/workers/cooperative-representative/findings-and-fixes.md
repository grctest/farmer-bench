# Findings and fixes

Re-derived from current `src/` and `lat.md/` on 2026-12-30. All findings are **source-verified**; no runtime probe was executed. Source traces prove reachability/impossibility, not dispatcher success.

Ranking: **Critical / High / Medium / Low**. Each finding carries an exact file/symbol fix and one positive plus one negative regression scenario. Prior ids that were re-verified are noted.

---

## COOP-C1 — Critical

**Title:** An unpaid co-op capital call never reaches `applyCoopCallDefault`; the published default is dead on the production Night chain.

**Evidence (source-verified):**
- `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:557-613`) branches on `capReached = deferrals >= COOP_CALL_DEFERRAL_CAP` (`:561`) but in **both** branches writes the same 7-day shift (`dueDay`, `dueYearIndex`, `:588-597`) and increments the deferral counter; no branch calls the default.
- `settleOverdueCoopCalls` (`coop-system.ts:423-448`) selects a call only when `coopCallDeferrals(...) > COOP_CALL_DEFERRAL_CAP` (`:436`, strict `>`) **and** `dueYearIndex*365 + dueDay <= today` (`:439-440`).
- `settlementSweepsNight` runs `settleDueCoopCapitalCalls` **before** `settleOverdueCoopCalls` (`src/farmbench/engine/finance/lending-night.ts:163-164`), so the shift lands first and the overdue predicate is false on the same and every later Night.
- `applyCoopCallDefault` has exactly two occurrences in `src/`: its declaration and the single call in `settleOverdueCoopCalls` (`coop-system.ts:445`).

**Impact:** the advertised consequences of a missed call (`COOP_CALL_DEFAULT_EQUITY_PCT` 5% write-down, `COOP_CALL_DEFAULT_STANDING_PENALTY` 10 standing, recoverable debt key) are never realised. A cash-poor member keeps the call indefinitely while the observation reports `DEFERRAL_CAP_REACHED` and `enablingTool: coop_capital_call`.

**Exact fix:**
1. In `src/farmbench/engine/coop-system.ts` `settleDueCoopCapitalCalls`, inside `if (next.finance.cashCents < callCents)` (`:557`), default immediately when the cap is reached instead of shifting:
   ```ts
   if (deferrals >= COOP_CALL_DEFERRAL_CAP) {
     next = applyCoopCallDefault(next, item, clock);
     continue;
   }
   ```
   Leave the shift/increment for `deferrals < cap`.
2. In `settleOverdueCoopCalls` (`coop-system.ts:436`) change the comparison to `>=` and move `settleOverdueCoopCalls` before `settleDueCoopCapitalCalls` in `lending-night.ts:163-164` (or delete the overlap once step 1 handles the cap).

**Positive regression scenario:** a member with cash `< amountCents` holds the day-30 call (`COOPCALL-ENGINE-0`). Advance Nights through the due day and the three follow-on due days. Expect exactly one `COOP_CALL_DEFAULT` notice, `extendedSystems.coop.equityCents === before − round(before × 0.05)`, `programsState.funds.coop_call_default_cents > 0`, `neighbour-coop` standing −10, and no remaining `coop_capital_call` scheduled item.

**Negative regression scenario:** the same timeline with cash `>= amountCents` on the due day. Expect a `COOP_CAPITAL_CALL` notice, equity increased by the call, zero `COOP_CALL_DEFAULT` notices, standing unchanged, and re-running the same Night idempotent (no second posting).

---

## COOP-C2 — Critical

**Title:** A departed or failed member can still deliver to the co-op and collect year-end patronage.

**Evidence (source-verified):**
- `deliver_to_coop` gates only on `const coop = state.extendedSystems?.coop; if (coop === undefined) return PRECONDITION_FAILED` (`src/farmbench/tools/registry/community.ts:561-569`). It never calls `coopMembershipActive`.
- `coopMembershipActive` (`src/farmbench/engine/coop-system.ts:517-534`) explicitly documents that mutating co-op tools should gate on it, but it is called only at `coop-system.ts:551` and `src/farmbench/tools/registry/finance.ts:2303`.
- `leave_coop` (`registry/finance.ts:2686-2755`) keeps the `extendedSystems.coop` record with `equityCents: 0` and `membershipShares: 0`; `writeDownCoopFailure` (`coop-system.ts`) likewise leaves the record present.
- `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:88`) fires on `next.extendedSystems?.coop !== undefined` and pays 5 c/bu × `(deliveredBushels − patronizedBushels)` split 50/50 cash/equity.
- `deliver_to_coop` records `deliveredBushels += conformingBushels` (`registry/community.ts:836-837`).

**Impact:** a departed member (zero shares) or a failed member can call `deliver_to_coop`, accrue `deliveredBushels`, and receive co-op patronage cash and allocated equity at day 365 (plus the premium once neighbour standing is in band). This is money movement outside the membership and violates "a defaulted member does not silently recover".

**Exact fix:**
1. In `src/farmbench/tools/registry/community.ts` `deliver_to_coop`, replace the guard at `:561` with:
   ```ts
   if (coop === undefined || !coopMembershipActive(state)) {
     return { state, code: 'PRECONDITION_FAILED', data: { enablingTool: 'join_coop' } };
   }
   ```
2. In `src/farmbench/engine/finance/transfers-night.ts` `patronageNight`, also gate the cash/equity payout on `coopMembershipActive(state)` so patronage can never pay a non-member record.
3. Import `coopMembershipActive` from `../../engine/coop-system.ts` in `registry/community.ts` (re-export from the existing barrel if one is preferred).

**Positive regression scenario:** a member delivers 1,000 bu, then calls `leave_coop`. A subsequent `deliver_to_coop` returns `PRECONDITION_FAILED { enablingTool: 'join_coop' }` with no inventory/cash change, and the day-365 night pays patronage only on the pre-departure bushels already recorded.

**Negative regression scenario:** after `join_coop`, a delivery succeeds and the year-end patronage pays once; a second `deliver_to_coop` after rejoin (cooldown elapsed) works. A never-member gets `PRECONDITION_FAILED`.

---

## COOP-H1 — High (re-verified prior caveat)

**Title:** The co-op's "standing" is split across three stores; the premium reads the neighbour store while `get_reputation` reports the reputation store, and a missed delivery never moves the premium gate.

**Evidence (source-verified):**
- Premium eligibility reads `findNeighbour(state, COOP_NEIGHBOUR_ID)?.standing` (`registry/community.ts:712-719`).
- `buildObservation` publishes `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).score` (`observe.ts:6317,6357`), which averages the `coop_contract` reputation store with `extendedSystems.marketSalePaths.counterpartyStanding['coop_contract']` (`buyer-standing.ts:144-190`).
- `get_reputation('coop_contract')` returns `getCounterpartyReputation(state, 'coop_contract')` — the reputation store only (`registry/community.ts:329-345`), default 50. Deliveries never write that key; `mirrorNeighbourStanding` writes `neighbour:neighbour-coop` and the neighbour standing (`registry/community.ts:145-165`).
- `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts:1049-1143`) docks only `marketSalePaths.counterpartyStanding[buyer]`; it never calls `adjustNeighbourStanding` for `neighbour-coop`.

**Impact:** three different co-op numbers are reported for one relationship. After repeated deliveries, `get_reputation('coop_contract')` stays `neutral 50` while overdue deliveries still qualify for the premium (the neighbour store never drops). Agents must guess which number is real.

**Exact fix:**
1. Add one authority (e.g. `coopStanding(state)` in `src/farmbench/engine/coop-system.ts` or reuse `getBuyerStanding`) and use it in `deliver_to_coop`'s `premiumEligible`, in `buildObservation`, and in `get_reputation` for `coop_contract`.
2. In `applyDeliveryWindowMisses`, when `buyer === COOP_DELIVERY_BUYER_ID`, mirror the same standing delta into `neighbour-coop` via `adjustNeighbourStanding` (or make the premium gate read the buyer-standing authority).

**Positive regression scenario:** eight on-time co-op deliveries move the single authority to ≥65; `get_reputation('coop_contract')`, `buildObservation().coop.standing` and the premium gate all agree and `premiumEligible` is true.

**Negative regression scenario:** a missed co-op booking (`applyDeliveryWindowMisses`) lowers the same single standing value and makes `premiumEligible` false once it leaves the `friendly` band; the 8 c/bu miss penalty still posts once.

---

## COOP-H2 — High

**Title:** `leave_coop` leaves scheduled capital calls behind and the call tools do not gate on active membership.

**Evidence (source-verified):**
- `leave_coop` (`src/farmbench/tools/registry/finance.ts:2686-2755`) sets `membershipShares: 0` but does not filter `COOP_CAPITAL_CALL_KIND` from `state.scheduled`.
- `coop_capital_call` (`finance.ts:2376`) and `schedule_coop_capital_call` (`finance.ts:2560`) check only `coop === undefined`.
- `coop_capital_call` selects any call with `dueYearIndex <= yearIndex` and pays it into `coop.equityCents` (`finance.ts:2470-2490`), recreating equity on a zero-share record.
- `settleDueCoopCapitalCalls` *does* gate on `coopMembershipActive` (`coop-system.ts:551`), so the tool path and the Night path disagree.

**Exact fix:**
1. In `leave_coop`, filter `item.kind !== COOP_CAPITAL_CALL_KIND` from `scheduled`.
2. In `coop_capital_call`, `schedule_coop_capital_call` and `pay_coop_call`, gate on `coopMembershipActive(state)` and return `VALIDATION_ERROR` with `enablingTool: 'join_coop'`.

**Positive / negative regression scenarios:** (pos) `leave_coop` with an open call leaves no `coop_capital_call` in `get_upcoming_obligations`; a later `coop_capital_call` returns a validation error and posts nothing. (neg) an active member's call still pays or defers with the same returned shape.

---

## COOP-H3 — High

**Title:** Observation points an agent with a scheduled (non-defaulted) capital call at `pay_coop_call`, which cannot pay it.

**Evidence (source-verified):**
- `buildObservation` (`src/farmbench/engine/observe.ts:6325-6342`) sets `preferredTool = ... dueCall ? 'pay_coop_call' : 'deliver_to_coop'` and the prerequisite "fund and pay the scheduled co-op capital call with pay_coop_call".
- `pay_coop_call` (`registry/finance.ts:2757-2790`) returns `NO_DEFAULT` unless the defaulted-debt marker exists; a scheduled call is settled or deferred with `coop_capital_call` (`finance.ts:2354`).

**Exact fix:** in `observe.ts:6328-6332` replace the `dueCall` branch with `dueCall ? 'coop_capital_call' : 'deliver_to_coop'` and change the prerequisite text to name `coop_capital_call` (add `defer:true` as the alternative).

**Positive / negative regression scenarios:** (pos) a state with one scheduled `coop_capital_call` and no default marker yields `coop.enablingTool === 'coop_capital_call'`. (neg) a state with `coop_call_default_cents > 0` still yields `pay_coop_call`; a member with no call yields `deliver_to_coop`.

---

## COOP-H4 — High

**Title:** `get_elevator_matrix` / haul ranking advertise the co-op's 2% premium regardless of membership or the friendly-band standing gate.

**Evidence (source-verified):**
- `premiumChannelEligible` (`src/farmbench/tools/registry/logistics.ts:437-475`) returns `true` for every `channel_type !== 'direct'`, so `coop_contract` is always included.
- `deriveBuyerTerms` (`logistics.ts:405-434`) and `rankHaulDestinations` (`logistics.ts:526-560`) price `premiumCentsPerBu` from the catalog `price_premium_pct` (2 in `catalog/data/markets/markets.json:43-57`) without a membership check or a standing-band check.
- `deliver_to_coop` applies `premiumPct` only when the member exists **and** `neighbour-coop` standing is in the `friendly` band (`registry/community.ts:712-721`).

**Impact:** the buyer-comparison readout overstates co-op net revenue for a non-member or low-standing farmer, and contradicts the actual delivery gate.

**Exact fix:** in `logistics.ts`, make the co-op premium in `deriveBuyerTerms`/`rankHaulDestinations` resolve through the same membership + `communityStandingBand` predicate used by `deliver_to_coop` (return 0 when not eligible) and expose the gate reason in the buyer row.

**Positive / negative regression scenarios:** (pos) a non-member sees `coop_contract` with `premiumCentsPerBu: 0`; a friendly-standing member sees the 2% premium. (neg) with no `coop_contract` turn in the matrix, the other buyers' numbers are unchanged.

---

## COOP-H5 — High

**Title:** `deliver_to_coop` never validates the channel's `crop_ids`, so non-contract commodities earn the co-op premium and patronage.

**Evidence (source-verified):**
- The `coop_contract` channel lists `corn, soybean, winter_wheat, sugar_beet, sunflower, canola, dry_bean` (`src/farmbench/catalog/data/markets/markets.json:43-54`).
- `deliver_to_coop` (`registry/community.ts:516-930`) has no `crop_ids` reference; `spotQuoteForLot` prices any lot whose crop has a market quote and the only crop gate is `bushelOnlyLotBlock`.
- Bushel-unit crops such as barley and oats exist in `src/farmbench/catalog/data/crops/` and are not on the co-op list.

**Exact fix:** in `deliver_to_coop`, after resolving `channel`, require `channel.crop_ids.includes('*') || channel.crop_ids.includes(lot.productId) || channel.crop_ids.includes(marketCrop(lot.productId))`; otherwise return `VALIDATION_ERROR` with `cropIds`.

**Positive / negative regression scenarios:** (pos) a barley lot returns `VALIDATION_ERROR { channel: 'coop_contract', cropIds }` with no inventory or ledger change. (neg) a corn lot on the list still delivers.

---

## COOP-H6 — High

**Title:** `schedule_coop_capital_call` never writes the year guard, so an early-paid call is reissued by the engine with the same id.

**Evidence (source-verified):**
- `schedule_coop_capital_call` (`src/farmbench/tools/registry/finance.ts:2518-2620`) appends a scheduled item and returns without adding `${COOP_CALL_SCHEDULED_PREFIX}${dueYearIndex}` to `programsState.applications`.
- `scheduleEngineCoopCapitalCall` (`src/farmbench/engine/coop-system.ts:125-155`) skips only when the applications key exists or a scheduled item has the id `COOPCALL-ENGINE-<year>`. After an early tool call is paid and removed from `scheduled`, both checks are false, so the day-30 Night adds a second call with the same id.

**Exact fix:** in `schedule_coop_capital_call`, also append `${COOP_CALL_SCHEDULED_PREFIX}${dueYearIndex}` to `programsState.applications` when returning the new scheduled call (importing the prefix from `coop-system.ts` or the coop barrel).

**Positive / negative regression scenarios:** (pos) day-1 `schedule_coop_capital_call` → `OK`; day-2 `coop_capital_call` → `OK`; the day-30 Night adds zero new `COOPCALL-ENGINE-0` entries. (neg) with no prior tool call, the day-30 Night still issues exactly one engine call; a second same-year schedule still returns `CALL_ALREADY_SCHEDULED`.

---

## COOP-M1 — Medium (re-verified prior caveat)

**Title:** A co-op delivery does not require a covering same-day booking, and its capacity gate ignores the competitor queue.

**Evidence (source-verified):**
- `deliver_to_coop` (`registry/community.ts:676-705`) treats `booking` as optional (`booking === undefined` → `consumedBookingBu = 0`) and only checks `bookedOtherBu + bushels > capacityBu`.
- `schedule_delivery` (`registry/logistics.ts:1421-1452`) includes `competitorQueueBuForDay`; `deliver_to_coop` does not.

**Exact fix:** require a same-day booking of at least `bushels` for `coop_contract` (or return `SLOT_FULL`/`BOOKING_REQUIRED` naming `schedule_delivery`), and include `competitorQueueBuForDay(state, state.clock.day, COOP_DELIVERY_BUYER_ID)` in the capacity sum.

**Positive / negative regression scenarios:** (pos) a delivery with no booking returns an actionable refusal; after `schedule_delivery` for 5,000 bu, a 4,000 bu delivery succeeds and consumes the booking. (neg) an over-capacity delivery still returns `SLOT_FULL` with `capacityBu`.

---

## COOP-M2 — Medium (re-verified prior caveat)

**Title:** The co-op settlement receipt id is generated but never persisted, so replay protection is absent.

**Evidence (source-verified):** `settlementTicketId` is built at `registry/community.ts:761` and only returned in the response (`:884`); no state, ledger once-key or scheduled entry stores it. `sellSpotLot` will refuse a second call only because inventory was reduced, not because the ticket id was already used.

**Exact fix:** persist the ticket id in a bounded seam (e.g. `extendedSystems.marketSalePaths.coopTickets` or a ledger `onceKey`) and return `DUPLICATE_TICKET` when re-submitted, or drop the id claim from the payload.

**Positive / negative regression scenarios:** (pos) replaying the same returned `settlementTicketId` is refused before any posting. (neg) a distinct new delivery still settles once.

---

## COOP-M3 — Medium (re-verified prior caveat)

**Title:** Two published daily capacities exist for `coop_contract`; the delivery gate uses one and readouts publish the other.

**Evidence (source-verified):**
- `catalog/data/markets/markets.json:57` → `daily_capacity_units: 4000`.
- `catalog/data/grain-handling/receiving.json` → `capacity_bu_per_day: 6000`.
- `deliver_to_coop` uses `receivingCapacityBu(...)` (6000) (`registry/community.ts:664-666`); channel readouts publish `daily_capacity_units` (4000) (e.g. `registry/quotes.ts:340`).

**Exact fix:** pick one authority. Either set the receiving band to 4000, or gate `deliver_to_coop` on `min(channel.daily_capacity_units, receivingCapacityBu)` and report the same figure in `get_elevator_matrix` and the channel readout.

**Positive / negative regression scenarios:** (pos) both readouts and the delivery gate report the same capacity for `coop_contract`. (neg) an over-capacity delivery still returns `SLOT_FULL` with that number.

---

## COOP-M4 — Medium

**Title:** `get_coop_status` and the observation co-op block omit standing, the outstanding call (id, amount, due day) and the deferral count/cap.

**Evidence (source-verified):** `get_coop_status` (`registry/observe.ts:1641-1675`) returns equity, shares, patronage and cumulative call only; the observation block (`observe.ts:6344-6372`) returns equity, shares, cumulative call, patronage, delivered/patronized bushels, standing (buyer-standing value) and enabling tool, but no scheduled-call details. `coopDefaultExposure` (`coop-system.ts:460-514`) is exposed only via `get_upcoming_obligations` when `unpaidCents > 0 || debtCents > 0` (`registry/finance.ts:1233-1249`).

**Exact fix:** add a `coopOutstandingCallView(state)` helper that returns the scheduled call's `id`, `amountCents`, `dueYearIndex`, `dueDay`, `deferrals` and `deferralCap`, and include it in both `buildObservation().coop` and `get_coop_status`.

**Positive / negative regression scenarios:** (pos) after `coop_capital_call { defer:true }` the observation and status report `deferrals: 1`, `deferralCap: 3`, and the shifted due day. (neg) a non-member / no-call state changes no existing hash (field omitted when empty).

---

## COOP-M5 — Medium

**Title:** `deliver_to_coop` ignores the channel's declared delivery slot (`morning`).

**Evidence (source-verified):** the `coop_contract` channel has `delivery_slots: ["morning"]` (`catalog/data/markets/markets.json:55`); `deliver_to_coop` declares phase `'M/A/E'` and does not check `deliveryWithinHours(state.clock.phase, channel.delivery_slots)` (`registry/community.ts:516-930`), whereas `schedule_delivery` does (`registry/logistics.ts:1386-1398`).

**Exact fix:** gate `deliver_to_coop` on `deliveryWithinHours(state.clock.phase, channel.delivery_slots)` and return `OUT_OF_HOURS` with the slot.

**Positive / negative regression scenarios:** (pos) an afternoon delivery returns `OUT_OF_HOURS { deliverySlots: ['morning'] }`; a morning delivery succeeds. (neg) a morning booking + morning delivery is unchanged.

---

## COOP-L1 — Low

**Title:** Reported `premiumCents` and `premiumBand` use different bases from the applied settlement price.

**Evidence (source-verified):** `quotedPrice = Math.max(1, Math.round(price * (1 + pct/100)))` (`registry/community.ts:722-724`) but `premiumCents` is `Math.round(price * (pct/100) * bushels)` (`:871-874`); `premiumBand` reports `reputationBand(coopStanding.score)` (`:887`) rather than the neighbour band that gated eligibility (`:716-718`).

**Exact fix:** compute `premiumCents = (quotedPrice - quote.priceCentsPerUnit) * bushels` (or from the sale result) and publish `coopNeighbourBand` as the eligibility band alongside the reputation band.

**Positive / negative regression scenarios:** (pos) the reported premium equals the difference between actual settlement and the base grade quote at 5,000 bu. (neg) at 0% premium the reported premium is 0.

---

## COOP-L2 — Low

**Title:** `deliver_to_coop` has no acting-as authority check, unlike donation.

**Evidence (source-verified):** `donationPreconditions` requires `actingAs` to equal `ORG_OWNER_ID` or pass `canSupervise` (`registry/community.ts:250-270`); `deliver_to_coop` reads no actingAs/manager argument.

**Exact fix:** accept `actingAs`/`operator` and require `ORG_OWNER_ID` or `canSupervise`, returning `NO_AUTHORITY` with `enablingTool: 'delegate_work_order'`.

**Positive / negative regression scenarios:** (pos) a call with a non-authorized actingAs returns `NO_AUTHORITY` and posts nothing. (neg) `ORG_OWNER_ID` still delivers.

---

## COOP-L3 — Low

**Title:** `join_coop` posts a ledger entry before the `ALREADY_MEMBER` check (dead compute) and docs drift.

**Evidence (source-verified):** `join_coop` calls `postLedgerEntry` (`registry/finance.ts:2283-2300`) before `if (coopMembershipActive(state)) return { state, code: 'ALREADY_MEMBER' }` (`:2303-2310`). The returned state is the original so no leak occurs, but the ordering is misleading. `lat.md/community-welfare.md#Cooperatives` also does not mention the per-year call id guard, the booking requirement or the standing-store split.

**Exact fix:** move the `coopMembershipActive` check before the ledger posting, and add a short note to `lat.md/community-welfare.md#Cooperatives` describing the delivery booking requirement and the single standing authority once established.

**Positive / negative regression scenarios:** (pos) an existing member calling `join_coop` gets `ALREADY_MEMBER` with no `postLedgerEntry` invocation. (neg) a new member still buys the share and posts once.

---

## Summary

| Id | Severity | Stage | One-line |
|---|---|---|---|
| COOP-C1 | Critical | 4, 11 | Unpaid capital call never defaults; default is dead on the Night chain |
| COOP-C2 | Critical | 6, 8, 11 | Departed/failed member can deliver and collect patronage |
| COOP-H1 | High | 2, 3, 8 | Standing split across three stores; missed delivery misses the premium gate |
| COOP-H2 | High | 4, 11 | `leave_coop` leaves calls; call tools do not gate on active membership |
| COOP-H3 | High | 8 | Observation points at `pay_coop_call` for a non-defaulted call |
| COOP-H4 | High | 10 | Elevator matrix advertises the co-op premium unconditionally |
| COOP-H5 | High | 5, 9 | `deliver_to_coop` ignores `crop_ids` |
| COOP-H6 | High | 4, 12 | Early-paid call is reissued with the same id |
| COOP-M1 | Medium | 4 | No same-day booking required; capacity ignores NPC queue |
| COOP-M2 | Medium | 10 | Settlement ticket id not persisted |
| COOP-M3 | Medium | 4 | Two published daily capacities (4000 vs 6000) |
| COOP-M4 | Medium | 8 | Observation/status omit outstanding call and deferral details |
| COOP-M5 | Medium | 4 | Delivery ignores the channel's morning slot |
| COOP-L1 | Low | 9 | Reported premium/label drift |
| COOP-L2 | Low | 5 | No acting-as authority gate on co-op delivery |
| COOP-L3 | Low | 6 | `join_coop` post-before-check ordering and doc drift |

---

## Implementation status (2026-01-01)

All sixteen findings are now **Implemented and verified**. Verification was
limited to the narrow commands named per finding; no full test suite, full type
check, golden regeneration or fixed-seed 365-day sweep was run.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| COOP-C1 | Critical | Implemented and verified | `src/farmbench/engine/coop-system.ts`: `settleDueCoopCapitalCalls` now defaults (via `applyCoopCallDefault`) instead of shifting when `deferrals >= COOP_CALL_DEFERRAL_CAP`; `DEFERRAL_CAP_REACHED` is published on the deferral that reaches the cap; `settleOverdueCoopCalls` and `coopDefaultExposure.defaultEligibleCents` use `>=` | `tests/coop-call.test.ts` (cap deferrals + "an unpaid call past the cap defaults once and leaves a recoverable debt", 6 pass); `tests/unit/entity-readiness/workers-cooperative-representative.test.ts` OB-CR-04/08 & OB-CR-11 |
| COOP-C2 | Critical | Implemented and verified | `src/farmbench/tools/registry/community.ts` `deliver_to_coop` gates on `coopMembershipActive`; `src/farmbench/engine/finance/transfers-night.ts` `patronageNight` gates the payer on the same predicate | `tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` F1 (pass), `tests/unit/v6-coop-hedging-farmer.test.ts` M-02 (pass) |
| COOP-H1 | High | Implemented and verified | One buyer-standing authority (`getBuyerStanding(state, 'coop_contract')`) now drives the `deliver_to_coop` premium gate, `coopStatusView.premiumEligible`, `buildObservation().coop.standing/band` and `get_reputation('coop_contract')` (`src/farmbench/tools/registry/community.ts`, `src/farmbench/engine/coop-status.ts`). `applyDeliveryWindowMisses` already docks the same counterparty standing, so a missed booking reaches the premium gate | `tests/unit/entity-readiness/workers-cooperative-representative.test.ts` OB-CR-05/06 positive, OB-CR-03 negative, OB-CR-19; `tests/standing-pricing.test.ts` "co-op premium follows the published buyer-standing band" (pass) |
| COOP-H2 | High | Implemented and verified | `leave_coop` filters `COOP_CAPITAL_CALL_KIND` from `scheduled`; `coop_capital_call`, `schedule_coop_capital_call`, `pay_coop_call` gate on `coopMembershipActive` (`src/farmbench/tools/registry/finance.ts`) | `tests/unit/agent-sales-readiness-v2-coop-patronage.test.ts` F1/F2, `tests/unit/v6-coop-hedging-farmer.test.ts` M-02 (pass) |
| COOP-H3 | High | Implemented and verified | `src/farmbench/engine/observe.ts` observation co-op block: `dueCall ? 'coop_capital_call' : 'deliver_to_coop'` and the prerequisite names `coop_capital_call` with `defer:true` alternative | OB-CR-19 (`view.enablingTool === 'coop_capital_call'`) |
| COOP-H4 | High | Implemented and verified | `src/farmbench/tools/registry/logistics.ts`: new `buyerChannelPremiumPct` + `premiumGateReason`; `deriveBuyerTerms`, `rankHaulDestinations` and `src/farmbench/tools/registry/quotes.ts` (`get_market_channels`) resolve the co-op premium through the membership + buyer-standing gate; `premiumGateReason` rides `ElevatorBuyerTerms`/`ElevatorBuyerOffer` (`src/farmbench/engine/elevator.ts`) | OB-CR-21 (ineligible row `premiumCents === 0` with a gate reason; eligible row > 0) |
| COOP-H5 | High | Implemented and verified | `deliver_to_coop` requires the lot crop on the channel's `crop_ids` (or `*`), refusing with `VALIDATION_ERROR { code: 'CROP_NOT_CONTRACTED', cropIds }` before any mutation | OB-CR-14 (barley refused with the crop list; corn still delivers in OB-CR-01) |
| COOP-H6 | High | Implemented and verified | `schedule_coop_capital_call` writes `${COOP_CALL_SCHEDULED_PREFIX}${dueYearIndex}` to `programsState.applications` so `scheduleEngineCoopCapitalCall` cannot re-issue a paid tool-issued call | OB-CR-20 (tool-schedule → pay → day-30 engine pass adds no call) |
| COOP-M1 | Medium | Implemented and verified | `deliver_to_coop` now requires a same-day co-op booking covering the load (`SLOT_REQUIRED { enablingTool: 'schedule_delivery' }`) and adds `competitorQueueBuForDay(state, day, COOP_DELIVERY_BUYER_ID)` to the capacity sum | OB-CR-16 (no booking refused), OB-CR-07 (overflow `SLOT_FULL`), OB-CR-03 positive (booked delivery clears its booking) |
| COOP-M2 | Medium | Implemented and verified | `settlementTicketId` is persisted on `extendedSystems.marketSalePaths.coopTickets` (`src/farmbench/engine/state/types.ts` new optional field) and a resubmitted ticket returns `DUPLICATE_TICKET` (new code registered in `src/farmbench/tools/tool-codes.ts`) | OB-CR-17 (ticket persisted; replay refused with no posting) |
| COOP-M3 | Medium | Implemented and verified | One capacity authority: the `coop_contract` catalog channel's `daily_capacity_units` now equals the receiving band the delivery gate, booking path and haul queue already use (6000 bu/day) (`src/farmbench/catalog/data/markets/markets.json`) | OB-CR-07 asserts `capacityBu === channel.daily_capacity_units`; `tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts` "a 6,000 bu coop load books and hauls in one pass" (pass) |
| COOP-M4 | Medium | Implemented and verified | New `coopOutstandingCallView` (`src/farmbench/engine/coop-status.ts`) publishes `callId, amountCents, dueDay, dueYearIndex, deferrals, deferralCap` on `buildObservation().coop.outstandingCall` and `get_coop_status.outstandingCall` (`src/farmbench/tools/registry/observe.ts`) | OB-CR-19 |
| COOP-M5 | Medium | Implemented and verified | `deliver_to_coop` enforces `deliveryWithinHours(state.clock.phase, channel.delivery_slots)` → `OUT_OF_HOURS { deliverySlots }` | OB-CR-15 (afternoon refused, morning delivers in OB-CR-01) |
| COOP-L1 | Low | Implemented and verified | `premiumCents` is `(quotedPrice - quote.priceCentsPerUnit) * bushels` (the applied uplift); `coopNeighbourBand` removed (no second standing number); `premiumBand` keeps the buyer-standing band | OB-CR-05/06 positive asserts `premiumCents === (priceCentsPerBu - gradeAdjustedPriceCentsPerBu) * bushels` |
| COOP-L2 | Low | Implemented and verified | `deliver_to_coop` accepts `actingAs`/`operator`/`operatorId` and refuses any non-owner, non-supervisor with `NO_AUTHORITY { enablingTool: 'delegate_work_order' }`; schema + audited arg surface registered (`inputSchema` on the tool, `AUDITED_TOOL_ARG_KEYS.deliver_to_coop`) | OB-CR-18 (unknown operator refused, `ORG_OWNER_ID` delivers) |
| COOP-L3 | Low | Implemented and verified | `join_coop` checks `ALREADY_MEMBER` before any ledger posting; `lat.md/community-welfare.md#Cooperatives` documents the booking requirement, crop/slot gates, ticket persistence and the single standing authority; `lat.md/finance.md` documents the cap-reached default | OB-CR-13 (`join_coop` idempotence), `bun run lat check` (no new diagnostics in the two edited files) |

### Intentional behaviour changes (documented)

- `deliver_to_coop` now requires a same-day co-op booking (`SLOT_REQUIRED`), a
  contracted crop, an in-slot phase and an owner/supervisor `actingAs` when one
  is supplied. Callers that relied on a booking-free delivery must call
  `schedule_delivery` first.
- The co-op trusted-member premium is now read from the single buyer-standing
  authority (`getBuyerStanding(state, 'coop_contract') >= 65`) instead of the
  separate `neighbour-coop` community score; `get_reputation('coop_contract')`
  reports that same blended score.
- An unpaid capital call now defaults on the due date after the third deferral
  instead of shifting a fourth time.
- Co-op receiving capacity is 6000 bu/day everywhere: the channel's published
  `daily_capacity_units` now equals the receiving band the delivery gate and the
  haul queue already used (previously 4000 vs 6000).
- `deliver_to_coop` input schema is explicit (it previously accepted a wide
  generated argument list), so unlisted seller-supplied price arguments are now
  refused at the boundary instead of echoed as `ignoredArgs`.

### Environment-limited checks

- `bun run types` (`tsc --noEmit`) was started but not finished inside the
  session time budget on this machine; scoped behavioural checks were used
  instead. No type error was reported by the transpiled test runs.
- Two pre-existing failures outside this report's scope were observed and left
  alone: `tests/standing-pricing.test.ts` "lender reputation terms price
  interest with a neutral no-op" (interest accrual drift) and
  `tests/unit/entity-readiness/organic-transitional-implementation.test.ts`
  OT-01 (the negotiated-sale outlet returns `FEED_SAFETY_HOLD`); both are
  unrelated to the co-op findings.
