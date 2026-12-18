# Findings and fixes — `neighbour-coop`, `coop_contract` channel

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading or economically exploitable; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift. All findings below are `source-verified` from the current tree; none required a runtime probe to establish.

Severity counts: High 1, Medium 5, Low 7. Resolved since prior audit: 1. Critical: 0.

---

## COOP-H1 (High) — The premium gate reads neighbour standing while buyer tools report a different store; a missed delivery never moves the premium gate

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` gates the 2% premium on `findNeighbour(state, COOP_NEIGHBOUR_ID)?.standing` → `communityStandingBand` ≥ `COOP_PREMIUM_NEIGHBOUR_BAND` (`friendly`), lines 677–687. `get_reputation` (same file, lines 423–475) reports the reputation store via `#getCounterpartyReputation`; `get_buyer`/observation use `#getBuyerStanding`, which blends reputation score with `marketSalePaths.counterpartyStanding` (`src/farmbench/engine/buyer-standing.ts#getBuyerStanding`). The observation `coop.standing` (`src/farmbench/engine/observe.ts#buildObservation`, lines 4530–4568) is the blended buyer score, not the neighbour score that actually pays the premium. A missed delivery is settled by `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (lines 1023–1116): it lowers `counterpartyStanding[buyer]` and posts the 8c/bu cash penalty, but never touches neighbour standing, `COUNTERPARTY.coopContract` reputation, or `delivery_miss:<buyer>`. No positive writer for `delivery_miss:` exists in current source (only reads/clears in `buyer-standing.ts`, `direct-channels.ts`, `logistics.ts`, `community.ts`), so `deliver_to_coop`'s `daysLate`/`standingDelta` (lines 664, 790–792) is always `0`/on-time. Three stores therefore describe the same relationship inconsistently.
- **Impact.** An agent cannot reason about the actual premium credential from the tools that advertise "standing"; consistent late/missed delivery does not downgrade the premium, and a collapse of buyer/reputation standing is invisible to the gate.
- **Fix.** Make one authority the premium input: in `src/farmbench/tools/registry/community.ts#deliver_to_coop`, replace the `findNeighbour` standing read with `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).score` band, and fold that score into `mirrorNeighbourStanding` so neighbour and buyer/reputation stores move together on delivery and on `applyDeliveryWindowMisses`. In `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, write `deliveryMissKey(buyer)` with the missed bushels and call `adjustReputation`/`adjustNeighbourStanding` for `COOP_DELIVERY_BUYER_ID`/`COOP_NEIGHBOUR_ID` (bounded delta) so a miss is visible to the premium gate. Publish the same score in `src/farmbench/engine/observe.ts#buildObservation` `coop.standing`.
- **Positive regression.** Deliver on time from standing 50: premium applies, neighbour/buyer/reputation scores all rise by the same published delta, `get_community` and `get_reputation('coop_contract')` agree with `coop.standing`.
- **Negative regression.** Miss a same-day co-op booking past its window: `delivery_miss:coop_contract` is written, premium band drops below `friendly` (premium 0), and all three standing reads fall; retry shows a specific `BUYER_SUSPENDED`/low-standing refusal, not the premium.

## COOP-M1 (Medium) — `deliver_to_coop` does not require the covering same-day booking it advertises

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` description says it "consumes a same-day co-op delivery booking", but lines 660–663 set `booking = coopBookings.find(...)`, `clearanceBu = booking === undefined ? 0 : bushels`, and the handler continues to `sellSpotLot` when `booking === undefined`. Lines 805–808 only remove the booking if one exists. The capacity check (line 647) adds the delivered bushels to `bookedCoopBu` whether or not a booking exists.
- **Fix.** In `#deliver_to_coop`, return `NO_DELIVERY_BOOKING` with `enablingTool: 'schedule_delivery'` when `booking === undefined` (or allow an explicitly documented "walk-in" path with a lower premium and no standing credit), and only then consume the booking and clear `deliveryMissKey`.
- **Positive regression.** Book `schedule_delivery` to `coop_contract` for N bu, deliver N bu same day: booking is removed, `clearanceBu = N`, `delivery_miss` cleared, on-time standing delta granted.
- **Negative regression.** Deliver with no booking: refused with `NO_DELIVERY_BOOKING`, inventory and ledger unchanged, no premium posted.

## COOP-M3 (Medium) — One co-op buyer publishes two different daily receiving capacities

- **Evidence.** `src/farmbench/catalog/data/markets/markets.json` `coop_contract.daily_capacity_units = 4000`, read by `src/farmbench/tools/registry/community.ts#deliver_to_coop` line 634. `src/farmbench/catalog/data/grain-handling/receiving.json` `coop_contract.capacity_bu_per_day = 6000`, read by `src/farmbench/tools/registry/logistics.ts#receivingCapacityBu`/`#remainingReceivingBu`/`#receivingDestinationCapacities` and shown in `get_elevator_matrix`, and used by `schedule_delivery`'s booking gate (logistics line 678, 1348).
- **Fix.** Single-source the capacity: have `#deliver_to_coop` call `receivingCapacityBu(context.catalog, canonicalDeliveryDest(COOP_DELIVERY_BUYER_ID))` instead of `channel?.daily_capacity_units ?? 4000`, and delete the `daily_capacity_units` row for `coop_contract` (or set both catalog rows to one published value with one source id).
- **Positive regression.** `get_elevator_matrix` shows 6,000 bu remaining for `coop_contract`; booking 5,000 bu and delivering 5,000 bu succeeds.
- **Negative regression.** A sixth 1,000 bu truck on the same day is refused with `SLOT_FULL` by both booking and delivery using the same published number; no second capacity is advertised.

## COOP-M4 (Medium) — A missed co-op delivery is not a co-op default and does not touch the premium gate

- **Evidence.** `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` settles a missed co-op delivery booking with a generic `DELIVERY_WINDOW_MISSED` notice, an 8c/bu `cash` posting and a `counterpartyStanding` hit only. `src/farmbench/engine/coop-system.ts#scheduleEngineCoopFailure` escalates only on `coop_call_default:` markers (capital-call defaults), never on delivery misses; `#applyCoopCallDefault` is the only default writer. The premium gate (see COOP-H1) is neighbour standing, which the miss never changes.
- **Fix.** Add a delivery-default seam: in `#applyDeliveryWindowMisses`, when `counterpartyKind(buyer) === 'coop_buyer'`, write a bounded `coop_delivery_default:` marker and route through a new `applyCoopDeliveryDefault` in `src/farmbench/engine/coop-system.ts` that applies the published `COOP_CALL_DEFAULT_STANDING_PENALTY`-style delta to `adjustNeighbourStanding` and `adjustReputation(COUNTERPARTY.coopContract, …)`, and posts the penalty once. Publish the enabling tool `pay_coop_call`/`deliver_to_coop` in the notice.
- **Positive regression.** Repeated missed co-op deliveries lower neighbour standing below `friendly`; the next `deliver_to_coop` shows `premiumEligible: false` and no premium is paid.
- **Negative regression.** A single missed booking cannot mint cash or reset standing; replaying the missed Night cannot double-post the penalty (id-derived notice/once key).

## COOP-M6 (Medium) — `deliver_to_coop` ignores the channel's crop list and delivery slot

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` declares phase `M/A/E` and only checks `lot.unit === 'bu'`; it never reads `channel.crop_ids` (markets.json `coop_contract.crop_ids`) or `channel.delivery_slots` (`["morning"]`). `src/farmbench/tools/registry/logistics.ts#deliverySlotsForDest` does read the co-op channel slot for bookings, so booking and settlement can disagree.
- **Fix.** In `#deliver_to_coop`, after resolving `channel`, reject with `CROP_NOT_CONTRACTED` when `lot.productId` (or `marketCrop(...)`) is not in `channel.crop_ids`, and with `DELIVERY_SLOT_CLOSED` (`enablingTool: 'end_phase'`/`advance_one_day`) when `state.clock.phase` is not in `channel.delivery_slots` mapped through the same phase↔slot helper used by `#deliverySlotsForDest`.
- **Positive regression.** A contracted corn lot delivered in the morning slot settles with premium.
- **Negative regression.** A bushel lot of a non-contracted crop, or an afternoon/evening delivery, is refused with a named code and no inventory/cash movement.

## COOP-M7 (Medium) — Co-op delivery skips the lien-aware sale gate used by other outlets

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` calls `neighbourSaleBlock` (hold/residue/traceability/grade) and `sellSpotLot`, but never calls `src/farmbench/engine/lender.ts#lienSaleGuard`/`#lienSaleStatusForLot`. Spot (`markets.ts` line 208), direct (`market-channels.ts`), processing/logistics and contract delivery (`marketing-contracts.ts` line 1187) all consult the lien gate first.
- **Fix.** In `#deliver_to_coop`, before `sellSpotLot`, call `lienSaleStatusForLot(state, lot.id)` and refuse with its `code`/`enablingTool` (`pay_off_lien`/`release_lien`) when `saleBlocked`, mirroring `market-channels.ts#sell_direct` (lines 766, 818).
- **Positive regression.** An unpledged conforming lot delivers and settles normally.
- **Negative regression.** A lot with a recorded collateral pledge is refused at `deliver_to_coop` with `saleBlocked`/`pay_off_lien`; ledger and inventory are unchanged.

## COOP-M2 (Low) — Co-op settlement receipt id is generated but never persisted

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` line 727 builds `settlementTicketId = SETTLE-COOP-<year>-<day>-<lot>-<postings+1>` and only echoes it in `data` (line 856). No ledger once-key, fund marker or notice carries it (only other occurrence is a frontend alias in `src/_astro/src/game/entity-options.ts#...`). Double-spend is prevented incidentally by `sellSpotLot` consuming the lot, not by the advertised id.
- **Fix.** Persist the id through `postOnceKeyedLedgerEntry` (as `src/farmbench/engine/transfers-night.ts#patronageNight` does) keyed on `settlementTicketId`, or drop the field from `data` and stop advertising it as a receipt.
- **Positive regression.** First delivery posts and echoes the persisted ticket id; observation/status can read it back.
- **Negative regression.** Replaying the same lot/id is refused by the once-key before any ledger write, with a specific `ALREADY_SETTLED` code.

## COOP-L1 (Low) — Premium threshold constant is published but not the applied authority

- **Evidence.** `src/farmbench/tools/registry/community.ts#COOP_PREMIUM_MIN_NEIGHBOUR_STANDING = 65` is only echoed in `deliver_to_coop` data (line 858). The gate at lines 682–684 compares band indices via `COMMUNITY_BAND_ORDER.indexOf(communityStandingBand(...)) >= indexOf(COOP_PREMIUM_NEIGHBOUR_BAND)`. The numeric constant is not consulted.
- **Fix.** In `#deliver_to_coop`, compute `premiumEligible = coopNeighbourStanding >= COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` and derive `COOP_PREMIUM_NEIGHBOUR_BAND` from `communityStandingBand(COOP_PREMIUM_MIN_NEIGHBOUR_STANDING)`, so one constant is authoritative.
- **Positive regression.** Standing exactly 65 yields premium; 64 does not, matching the published number.
- **Negative regression.** Editing only the band constant can no longer silently move the effective numeric threshold.

## COOP-L2 (Low) — Reported premium and price are not the settled amounts

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` returns `priceCentsPerBu: quotedPrice` and `premiumCents: round(quote.priceCentsPerUnit * premiumPct/100 * bushels)` (lines 848–853), but settlement uses `buildSettlementTicket` with scale shrink and drying fee and pays on `conformingBushels` (lines 699–747). The reported premium/price omit shrink, drying and rounding to the graded settled price.
- **Fix.** Populate `data` from `ticket` and `sale` (`settlementTicket.netCents`, `sale.revenueCents`, `sale.paidQuantity`) and report premium as `round(quotedPrice - quote.priceCentsPerUnit) * bushels`, labelling the pre-shrink quote explicitly as `gradedQuoteCentsPerBu`.
- **Positive regression.** Wet lot: reported premium, net and bushels equal the posted ledger lines exactly.
- **Negative regression.** Dry conforming lot: reported and settled amounts agree within rounding and the additive ticket reconciles to `revenueCents`.

## COOP-L3 (Low) — Cap-reached notice names `coop_capital_call` after the same Night's default

- **Evidence.** `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` emits `DEFERRAL_CAP_REACHED` with `enablingTool: 'coop_capital_call'` (line 536) when cash is short and the cap is reached. In the same Night pass, `#settleOverdueCoopCalls` (called immediately after in `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, lines 116–117) defaults the call and emits `COOP_CALL_DEFAULT` with `enablingTool: 'pay_coop_call'` (coop-system line 299). The first notice's enabling tool is stale.
- **Fix.** In `#settleDueCoopCapitalCalls`, set the cap-reached notice `enablingTool: 'pay_coop_call'` (matching `#applyCoopCallDefault`) and include the default key, or have `#settleOverdueCoopCalls` supersede/clear the earlier notice id when it defaults the same item.
- **Positive regression.** After a capped miss, the overdue notice and the default notice both point to `pay_coop_call`.
- **Negative regression.** No notice advertises a tool that no longer applies to the item's state.

## COOP-N1 (Low) — Year-end patronage settlement is unreachable in a normal co-op season

- **Evidence.** `src/farmbench/tools/registry/community.ts#deliver_to_coop` pays cash+equity patronage at every delivery and increments both `deliveredBushels` and `patronizedBushels` by `conformingBushels` (lines 748–823), so `src/farmbench/engine/finance/transfers-night.ts#patronageNight` sees `eligibleBushels = 0` on day 365 and takes the no-payment branch (lines 81–175). No other writer increments `deliveredBushels` without `patronizedBushels`. The documented "patronage settles before tax on the final night so co-op cash is included in measured income" is therefore never exercised for the reachable co-op path.
- **Fix.** Either state-derived: stop paying patronage at delivery, accumulate `deliveredBushels` only, and let `#patronageNight` pay once per year; or correct `lat.md/finance.md`/`lat.md/community-welfare.md` to say patronage is paid per delivery and the day-365 pass only closes the year. Keep the once-per-year invariant and NAV parity intact.
- **Positive regression.** Day-365 NAV and cash include exactly one patronage posting per delivered bushel, whichever path owns the payment.
- **Negative regression.** Delivering on multiple days cannot double-pay the same bushel; the day-365 pass cannot add a second payment.

## COOP-N2 (Low) — Co-op commitment tools do not apply the `ORG_OWNER_ID` authority gate

- **Evidence.** `src/farmbench/tools/registry/community.ts` imports `canSupervise`/`ORG_OWNER_ID` (line 49) and applies them only in the `donate` handler (lines 307–319). `deliver_to_coop`, `join_coop`, `leave_coop` and the capital-call tools in `src/farmbench/tools/registry/finance.ts` have no `actingAs`/authority check. The benchmark has a single operator, so no exploit is reachable, but the prompt's "who may commit the farm" gate is not represented on the co-op path.
- **Fix.** Add an optional `actingAs` argument to `deliver_to_coop`/`join_coop`/`leave_coop` and gate on `actingAs === ORG_OWNER_ID || canSupervise(state, actingAs)` with `NO_AUTHORITY`, mirroring `#donate`; or document that co-op commitment is owner-implicit in the single-operator dispatcher.
- **Positive regression.** Owner-identified delivery/join/leave succeeds.
- **Negative regression.** A non-owner `actingAs` is refused with `NO_AUTHORITY` and no state mutation.

## COOP-N3 (Low) — Paying a defaulted call restores equity but not standing

- **Evidence.** `src/farmbench/tools/registry/finance.ts#pay_coop_call` description explicitly says "The standing consequence of the default is not erased"; it posts `coop_equity`/`cash` and zeroes the debt, but calls neither `adjustNeighbourStanding` nor `adjustReputation`. `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` had applied −10 to both. The only public standing-recovery path is the +2 on-time delta in `#deliver_to_coop`.
- **Fix.** If the design intends recovery, have `#pay_coop_call` apply a bounded positive delta to `COOP_NEIGHBOUR_ID` and `COUNTERPARTY.coopContract` mirroring the default hit, behind a once-key so repeated payment cannot farm standing; otherwise document the standing scar as intentional and add it to `get_coop_equity`/observation data.
- **Positive regression.** Paying a defaulted call restores equity and, if recoverable, moves standing back within the published band without exceeding the pre-default score.
- **Negative regression.** A defaulted member cannot silently return to `friendly` without an on-time delivery or an explicit published remedy; repeated payment grants no extra standing.

---

## Resolved since prior audit

### COOP-M5 — Defaulted-call debt was reported unreachable across the year boundary (now resolved)

- **Prior claim** (`core_plans/_work/findings_index.jsonl` S6 / `core_plans/_work/digests/C15-workers.md`): "Defaulted-call debt is unreachable across the year boundary."
- **Current source** (`source-verified`): `src/farmbench/engine/coop-system.ts#coopCallDebtKey` ignores its year argument and returns the constant `coop_call_default_cents`; `#consolidateLegacyCoopCallDebt` folds any legacy `coop_call_default_cents:<year>` balances into that key; `#outstandingCoopCallDebtCents` reads the constant plus legacy keys; `src/farmbench/tools/registry/finance.ts#pay_coop_call` reads `outstandingCoopCallDebtCents(state)` regardless of clock year and is phase `M/A/E` with no prerequisite; `#settleDefaultedCoopCallPayables` clears the payable leg once the restorable balance is zero. The invariant hub (`src/farmbench/engine/state/invariants.ts#assertCoopState`) validates both the constant debt key and default/payable markers. Debt and the recovery tool therefore persist and remain callable across a year boundary.
- **Status:** closed as resolved in current source. Not re-probed at runtime; closure is source structural only.
