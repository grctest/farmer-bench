# Digest C35 - sales-outlets
Scope: 24 audits (agent-sales-readiness-v2). Severity totals: C0 H19 M73 L74 I8.
Audits digested: 37-coop-patronage, 38-direct-channel, 39-specialty-contract, 40-malting-barley-settlement, 41-value-added-goods, 42-processing-custom-slaughter, 43-live-animal-auction, 44-negotiated-sale, 45-cull-cow-sale, 46-calf-piglet-product, 47-deadstock-versus-cull, 48-used-equipment-sale, 49-machinery-auction, 50-machine-age-condition, 51-structure-land-sale, 52-land-auction, 53-solar-wind-electricity, 54-net-metering, 55-biogas-revenue, 56-ecosystem-credit-sale, 57-custom-hire, 58-forage-seed-byproduct, 59-florist-direct-bunch, 60-flower-cull-compost

## Clusters
### K1. Specialty programme gates check ids, not evidence (4H 5M; 9 findings across 2 audits)
- Root cause: identity gates validate the presence of document ids or strings and default to pass when the audit/seed chain is absent; the IP premium pays before a signed contract exists.
- Modules/files: markets-specialty.ts, specialty-contracts.ts, crop-completion-harvest.ts, crop-quality.ts.
- Representative findings: `39-specialty-contract#H1` - Documents are checkbox ids and are skipped without a contract; `39-specialty-contract#H2` - Stewardship audit gate fails open; `39-specialty-contract#H3` - Isolation evidence is caller-supplied; `40-malting-barley-settlement#H2` - The claim reads harvest-time seed germination while storage decay updates the lot.
- Fix sketch: persist typed evidence per document and gate on it; default every `requires*` gate to false; require a signed contract for any programme premium; recompute malting claim from current lot moisture/germination/DON at settlement.
- Acceptance: a programme premium without signed contract and persisted audit evidence is refused; an eligible fully-evidenced contract still pays exactly once.
- Priority: P0 - premiums are paid against checkbox evidence and a caller-supplied isolation distance.

### K2. One sale, multiple settlement authorities; receipt reports a different figure (2H 5M; 7 findings across 7 audits)
- Root cause: the tool response, the settlement helper and the quote each compute the same money independently, and the receipt is assembled from the pre-settlement variable rather than the posted ledger amount.
- Modules/files: markets-specialty.ts, market-channels.ts, markets.ts, livestock-processing.ts, quotes.ts.
- Representative findings: `40-malting-barley-settlement#H1` - The malting receipt reports the commodity figure, not the posted settlement; `39-specialty-contract#M1` - Malting settlement reports a different figure than it posts; `42-processing-custom-slaughter#M1` - The reported welfare multiplier is not the applied one; `38-direct-channel#M1` - Channel read publishes the headline premium, not the effective one.
- Fix sketch: return the posted figure and label the commodity figure separately; extract one `settleMaltingLot`/sale helper shared by every outlet; publish effective premium, labour and net in the read.
- Acceptance: receipt `settlementCents` equals the cash posting for every outlet; a second outlet for the same lot returns the same number.
- Priority: P1 - agents cannot reconcile cash against the receipt.

### K3. Standing is recorded or read but is not the pricing authority (1H 5M; 6 findings across 5 audits)
- Root cause: standing is keyed by channel id in some outlets and a fixed counterparty in others, and several sale paths write reputation without ever feeding the score into the price multiplier.
- Modules/files: buyer-standing.ts, market-channels.ts, direct-channels.ts, markets.ts, registry-livestock.ts.
- Representative findings: `38-direct-channel#H2` - Livestock direct sales pay a flat premium, not the standing-scaled one; `59-florist-direct-bunch#F3` - Livestock direct sales do not scale the premium by standing; `43-live-animal-auction#M4` - No buyer-standing effect on an auction sale; `45-cull-cow-sale#M7` - `cull_livestock` records no buyer standing.
- Fix sketch: one standing key and one multiplier helper consumed by crop, livestock, auction and cull outlets; record standing on every economic sale.
- Acceptance: the same channel/standing yields the same premium across crops and livestock; a blacklisted buyer still blocks.
- Priority: P1 - standing is a dead input on several outlets.

### K4. Delivery slots and windows are not enforced (1H 2M 1L; 4 findings across 4 audits)
- Root cause: sell tools accept any phase and book capacity against the send day, while the catalog `delivery_slots`/contract window is only read by the logistics path.
- Modules/files: market-channels.ts, markets.json, markets.ts, livestock-processing.ts.
- Representative findings: `42-processing-custom-slaughter#H1` - Slot capacity is booked against the send day, not the pickup day; `38-direct-channel#M3` - Channel delivery slots are not enforced; `39-specialty-contract#M6` - Delivery window and standing consequences are not enforced; `59-florist-direct-bunch#F4` - The florist channel's delivery slot is not enforced.
- Fix sketch: compare `phaseDeliverySlot(clock.phase)` to channel/contract slots and return `OUT_OF_HOURS`/`DELIVERY_SLOT_MISMATCH`; read and book `processorBookedHead` on `slot.slotDay`.
- Acceptance: an out-of-slot sale is refused with the next slot named; two deliveries into the same future day cannot exceed capacity.
- Priority: P1 - capacity can be exceeded and slots are decorative.

### K5. A named lotId bypasses the accepted-grade gate (1H; 1 finding across 1 audit)
- Root cause: the grade filter runs on `eligibleLots` but `requestedLot` is resolved from a product/unit/quantity filter that never re-checks grade.
- Modules/files: market-channels.ts, direct-channels.ts.
- Representative findings: `59-florist-direct-bunch#F1` - A named `lotId` bypasses the accepted-grade gate.
- Fix sketch: re-check `channelAcceptsGrade(requestedLot)` after resolution and refuse with `GRADE_NOT_ACCEPTED` plus `enablingTool: 'sell_direct'`.
- Acceptance: a cull bunch sold by lot id to `florist_direct` is refused with no cash/inventory/standing change; an accepted-grade named lot still sells.
- Priority: P1 - off-grade produce earns the premium channel instead of the cull discount.

### K6. Ecosystem-credit settlement: advisory clawback, note-based dedupe, NAV double count (1H 2M 2L; 5 findings across 1 audit)
- Root cause: clawback/cancel are pure functions with no registered tool or ledger legs, settlement dedupes on a permanent note string, and the read tool prices records that scoring already excludes.
- Modules/files: ecosystem-markets.ts, advanced-systems.ts, observe-views.ts, financial-lifecycle.ts.
- Representative findings: `56-ecosystem-credit-sale#F1` - Clawback is advisory only; `56-ecosystem-credit-sale#F2` - A settled record can never settle again after later-year re-verification; `56-ecosystem-credit-sale#F4` - `get_ecosystem_markets` NAV double-counts settled credits; `56-ecosystem-credit-sale#F6` - Two auto-settlement paths with different price bases.
- Fix sketch: register `cancel_ecosystem_enrollment`, post `other_income`/cash clawback legs with a once key, stamp typed year/day settlement fields, filter settled records in the read, and use one auto-settlement authority.
- Acceptance: a permanence breach debits cash once and removes the record from NAV; a year-2 verification can settle while a second settlement of the same year cannot.
- Priority: P1 - advertised liability is unsettleable and NAV is overstated.

### K7. Cull outlets diverge from the shared sale path (1H 1M 1L; 3 findings across 1 audit)
- Root cause: `cull_livestock` is a parallel sale implementation that prices from the default base without the cull curve, welfare gating, or reputation writes.
- Modules/files: animal-care.ts, registry-livestock.ts, livestock-breeding.ts, livestock-welfare.ts.
- Representative findings: `45-cull-cow-sale#H1` - `cull_livestock` bypasses the cull price curve; `45-cull-cow-sale#M6` - Critical transport welfare does not block, and issues are not returned; `45-cull-cow-sale#L3` - The advisory cull class is computed then unused.
- Fix sketch: route `cull_livestock` through `sellLivestock` (or call `cullPriceCurve` with the derived class/months) and share transport validation.
- Acceptance: the same animal pays the same at both cull outlets; a welfare violation blocks or records identically at both.
- Priority: P1 - the same cow pays 1.0x at one outlet and 0.6x at the other.

### K8. Negotiation session state is not authoritative (1H 3M; 4 findings across 1 audit)
- Root cause: the reservation is recomputed from a mutable relationship score on reopen/counter, reopens are free and unlimited, and acceptance does not validate the settlement band.
- Modules/files: negotiation.ts, leases.ts, advanced-systems.ts, advanced-systems-state.ts.
- Representative findings: `44-negotiated-sale#H1` - The hidden reservation can be probed across free same-day reopens; `44-negotiated-sale#M1` - Counter schedule drifts from the acceptance threshold; `44-negotiated-sale#M2` - An accepted deal can be unsettleable; `44-negotiated-sale#M3` - The agreed price is the farmer's ask, not a cleared quote.
- Fix sketch: persist the reservation per session and pass it into round quotes; re-seed on a monotonic reopen counter or charge/cap reopens; check the 0.5x-2x band at acceptance.
- Acceptance: a same-day reopen does not reproduce the same oracle/charges a fee; an accepted deal always settles.
- Priority: P1 - the hidden reservation is recoverable for free.

### K9. Auction outlets hide engine parameters and are not sealed (1H 3M 3L; 7 findings across 3 audits)
- Root cause: reserve/shrink/hammer inputs are private literals while quotes use different bases and seeds, and bid attempts are not consumed while neighbour bids are echoed.
- Modules/files: registry-livestock-depth.ts, machinery-auction.ts, land-auctions.ts, lease-engine.ts, machinery.ts, quotes.ts.
- Representative findings: `43-live-animal-auction#H2` - The reserve is engine-set, private and invisible; `52-land-auction#FB-52-02` - Sealed bids are retriable and neighbour bids are returned; `49-machinery-auction#FB-49-01` - Pre-listing hammer estimate uses a different seed and book basis; `52-land-auction#FB-52-01` - Sale-lot clearing gates on the catalog reserve, not the engine reserve.
- Fix sketch: publish reserve/estimate from the same function used at settlement; persist one bid attempt per lot/window and redact competing bids until close; use `max(catalog, engine)` reserve for sale lots.
- Acceptance: quote equals settlement for the same seed/day/machine; a second bid returns `BID_ALREADY_SUBMITTED`; a below-engine bid is refused.
- Priority: P1 - reserve choice is uninformed and the sealed-bid mechanic is defeated.

### K10. Caller authority args are echoed as ignored instead of rejected (2M 8L; 10 findings across 10 audits)
- Root cause: tool schemas are open, so price/grade/head/transport arguments are collected into `ignoredArgs` and the call still returns OK.
- Modules/files: input-schema-fallbacks.ts, machinery.ts, markets.ts, market-channels.ts, land-auctions.ts, diversification.ts, finance.ts.
- Representative findings: `46-calf-piglet-product#FB-46-03` - Weaned-lot `head` argument accepted but silently ignored; `47-deadstock-versus-cull#FB-47-01` - Live cull sale ignores caller price instead of rejecting it; `59-florist-direct-bunch#F5` - Caller price/grade labels are ignored rather than rejected; `54-net-metering#F3` - Caller price/kWh args are ignored, not refused.
- Fix sketch: closed argument schemas, or return a typed `IGNORED_ARGUMENT` warning / `INVALID_ARGUMENT` for authority-bearing keys; keep `ignoredArgs` only for read-only echoes.
- Acceptance: supplying a price/grade/head key yields the warning or rejection and unchanged settlement; omitting it keeps the current payload.
- Priority: P2 - no cash leak, but agents believe their input was honored.

### K11. Machinery/asset valuation authorities are split across NAV, quote, observation and sale (2M 4L; 6 findings across 5 audits)
- Root cause: NAV and observation read stored resale/book value while the sale and auction outlets price through different depreciation, appraisal and haircut functions; advisory projections are labelled as NAV.
- Modules/files: scoring.ts, machinery.ts, transaction-friction.ts, observe-views.ts, structures.ts, leases.ts, diversified-enterprises.ts.
- Representative findings: `48-used-equipment-sale#FB-48-01` - NAV machinery bucket and the as-of sale quote use different resale authorities; `50-machine-age-condition#FB-50-01` - Opening-fleet NAV re-bases to the haircut quote on first condition write; `51-structure-land-sale#FB-51-02` - `sell_structure` measures gain/loss against its own quote; `53-solar-wind-electricity#FB-53-03` - `navDeltaCentsPerAcre` is an advisory one-year projection echoed as NAV.
- Fix sketch: stamp opening resale through the same `realisticResaleValueCents` basis, or price the NAV bucket with the as-of quote; share one depreciation function; rename projections.
- Acceptance: the machinery NAV bucket equals the sum of as-of sale quotes and a repair's NAV delta equals resale delta minus cost; projection fields no longer carry NAV labels.
- Priority: P1 - selling always drops NAV by more than the cash received.

### K12. Prices and rates are engine literals without catalog/provisional provenance (5M 1L; 6 findings across 6 audits)
- Root cause: the same price lives twice (terms table and engine constant) or as a private literal with no catalog row, provisional register entry or calibration band.
- Modules/files: specialty-contracts.ts, market-sale-paths.ts, value-added-processing.ts, livestock-breeding.ts, direct-channels.ts, registry-livestock-depth.ts.
- Representative findings: `45-cull-cow-sale#M1` - The base cull price is an uncalibrated engine literal; `41-value-added-goods#M3` - `PROCESSING_LINES` is not catalog-loaded and prices are uncalibrated; `59-florist-direct-bunch#F2` - Bunching labour is cash-only and the hourly rate is a provisional literal; `40-malting-barley-settlement#M4` - Premium duplicated between terms and constants.
- Fix sketch: move each value to the catalog or provisional register with provenance and a calibration band; keep one authority per price.
- Acceptance: every price resolves from a catalog row or a documented provisional entry; settlement numbers stay unchanged until a calibration decision changes them.
- Priority: P2 - calibration and balance work is blocked, not the loop.

### K13. Co-op patronage and membership authorities are split (3M 2L; 5 findings across 1 audit)
- Root cause: patronage is paid at delivery and again by a Night branch that can never see eligible bushels; departure keeps the membership record active and call debt is keyed per year.
- Modules/files: transfers-night.ts, community.ts, finance.ts, coop-system.ts, coop.ts.
- Representative findings: `37-coop-patronage#C37-01` - The Night patronage distribution never has eligible bushels; `37-coop-patronage#C37-02` - Departure leaves the membership record active for capital calls; `37-coop-patronage#C37-03` - Defaulted call debt is stranded across the year boundary; `37-coop-patronage#C37-05` - Odd-cent patronage splits are not exactly half.
- Fix sketch: choose one patronage authority and delete the dead Night branch/once keys/notice; cancel or settle calls on departure and gate on shares; enumerate all `coop_call_default_cents:*` keys; document rounding.
- Acceptance: a real delivery followed by day-365 Night posts exactly one cash/equity split and a second Night posts nothing; a departed member is never charged a call.
- Priority: P1 - the documented year-end distribution is dead code.

### K14. Sale paths depend on the Night pass and on first-lot selection (2H 1M 1L; 4 findings across 2 audits)
- Root cause: finished-good sale picks the first matching lot and refuses it if expired, disposal requires the Night-stamped `spoiled` flag, and forage lot state is reconciled only at Night.
- Modules/files: markets.ts, value-added-processing.ts, forage.ts.
- Representative findings: `41-value-added-goods#H1` - An expired first lot blocks every sale of the same product; `41-value-added-goods#H2` - The spoilage refusal drops the enabling tool and lot id; `41-value-added-goods#M1` - Sale blocks by date while disposal requires the spoiled stamp; `58-forage-seed-byproduct#F2` - `sell_forage` does not reconcile the forage lot synchronously.
- Fix sketch: accept `lotId` or select the first non-expired lot; compute expiry in the disposal precondition; return lot id and `enablingTool`; decrement the linked forage lot in the sale handler.
- Acceptance: an expired first lot no longer blocks a sound lot; a genuinely expired lot is refused with lot id and the disposal tool named; forage status is current immediately after sale.
- Priority: P1 - one expired lot can lock a whole product line.

### K15. Hints, alerts and refusals name the wrong enabling tool (3M 2L; 5 findings across 5 audits)
- Root cause: opportunity/alert payloads hard-code a tool that is read-only or belongs to a different outlet.
- Modules/files: observe-views.ts, value-added-processing.ts, markets-specialty.ts, profit-opportunities.ts, structures.ts.
- Representative findings: `58-forage-seed-byproduct#F1` - `sell_forage_byproduct` advertises sales the tool cannot settle; `41-value-added-goods#M6` - Pre-expiry alert points at the wrong outlet; `40-malting-barley-settlement#M1` - `MALTING_SPEC_REQUIRED` names a read tool as the fix; `51-structure-land-sale#FB-51-01` - Structures observation names a read-only enabling tool instead of `sell_structure`.
- Fix sketch: name the actual settlement tool in every refusal/hint and split hints by product (hay/silage vs seed/byproduct).
- Acceptance: following any hint reaches a tool that can settle the item; read-only status tools remain discoverable under their own names.
- Priority: P2 - wasted agent turns, no value leak.

### K16. Processor queue read and slot ledger are not the booking authority (2M 4L; 6 findings across 1 audit)
- Root cause: the queue read is a hypothetical plan, capacity derives from current herd scale, and two slot counters are written and can drift.
- Modules/files: registry-livestock-depth.ts, livestock-processing.ts, markets.ts, market-system.ts.
- Representative findings: `42-processing-custom-slaughter#M2` - `get_processor_queue` is a hypothetical plan, not the queue; `42-processing-custom-slaughter#M3` - Processor capacity derives from current herd scale; `42-processing-custom-slaughter#L3` - Two slot counters can drift; `42-processing-custom-slaughter#M4` - Dressing yield applies to only three species.
- Fix sketch: build the read from scheduled items plus `processorSlotLedger`; derive capacity from the processor catalog or a fixed published constant; keep one counter with a migration.
- Acceptance: the queue read matches booked slots and sending animals does not shrink capacity; existing scheduled items still settle.
- Priority: P2 - planning surface is wrong but settlement works.

### K17. Custom hire double-counts caps, settlement and standing (4M 2L; 6 findings across 1 audit)
- Root cause: ancillary income is tracked in two state slices with different dedupe keys, and the standing hit is applied by both a direct reputation post and the hit helper.
- Modules/files: finance.ts, custom-job-market.ts, ancillary-income.ts, community.ts.
- Representative findings: `57-custom-hire#F3` - The same posted offer can settle through both tools; `57-custom-hire#F4` - Neighbour standing penalty applied twice on late/failed `accept_custom_job`; `57-custom-hire#F1` - Phase and season caps are tracked in two independent ledgers; `57-custom-hire#F2` - Late liability and standing are caller-attested.
- Fix sketch: one shared ancillary-usage slice and one settlement marker per offer; apply the standing hit once; derive lateness from the offer deadline.
- Acceptance: one offer pays once and the neighbour is charged `-hit` once; independent jobs still settle under the combined cap.
- Priority: P2 - double payment of a capped stream.

### K18. Digester double-counts manure and reports flat cash the ledger does not support (2M 2L; 4 findings across 1 audit)
- Root cause: biogas revenue derives digestate from herd head instead of withdrawn manure mass, and the tool overrides the ledger net with a flat contract number.
- Modules/files: diversified-enterprises.ts, manure-storage.ts, diversification.ts.
- Representative findings: `55-biogas-revenue#F1` - Digester does not consume manure; digestate double-counts the nutrient stream; `55-biogas-revenue#F2` - `settle_biogas_revenue` reports flat cash that the ledger does not support; `55-biogas-revenue#F3` - Herd and power gate only at construction.
- Fix sketch: debit the manure pool at settlement and derive `digestateKg` from withdrawn mass; return `contractRevenueCents` plus a ledger-derived `netCashCents`; re-check the herd/power gate at settlement.
- Acceptance: spreading and digesting the same manure cannot double-count nutrients; the tool's net cash equals the posted ledger legs.
- Priority: P1 - a nutrient/cash double count.

### K19. Annual energy settlement has no due-day gate, and power/utility paths advertise outlets that do not exist (4M 1L 1I; 6 findings across 3 audits)
- Root cause: annual settlement gates only on a year once key while revenue sums the whole season, and the standalone/utility paths expose surplus or a purchasable product with no consumer or sale outlet.
- Modules/files: diversified-enterprises.ts, diversification.ts, power-system.ts, utility.json, water-rights.ts, observe-views.ts.
- Representative findings: `53-solar-wind-electricity#FB-53-01` - Annual energy settlement has no due-day gate; `54-net-metering#F5` - Annual energy settlement has no day gate; `54-net-metering#F1` - Electricity catalog row is stranded; `54-net-metering#F6` - Manual irrigation ignores the power outage.
- Fix sketch: sum elapsed days or require a published due day; wire `creditStandalonePowerSurplus` to a settlement tool or stop advertising it; delete or fully wire the electricity row; gate irrigation on `powerAvailable`.
- Acceptance: day-1 settlement returns `SETTLEMENT_NOT_DUE` or elapsed-day revenue; year-end settles once and a second call returns `ALREADY_SETTLED`; an outage blocks manual pumping.
- Priority: P1 - full-season revenue is collectable on day 1.

### K20. Flower cull has no compost intake or waste duty, and routing depends on grade representation (3M 1L; 4 findings across 1 audit)
- Root cause: compost draws only from the manure pool, the waste system has no flower duty, and the unsound-grade quarantine blocks the dedicated cull channel depending on whether the cull is a stamped grade or a snapshot.
- Modules/files: manure-storage.ts, waste-system.ts, food-safety.ts, market-channels.ts, flower-enterprise.ts, flower-quality.ts.
- Representative findings: `60-flower-cull-compost#F1` - Flower cull cannot be composted; `60-flower-cull-compost#F3` - Cull routing depends on where the cull grade is stored; `60-flower-cull-compost#F2` - No flower-cull waste duty; `60-flower-cull-compost#F5` - Flower budget counts a missing grade as sound.
- Fix sketch: accept a named inventory lot as compost feedstock; add `flower_cull` to `WasteDutyKind`; derive cull status from `persistedFlowerSaleGrade` with an explicit disposal-sale exception; use the same authority in the budget.
- Acceptance: a stamped cull can reach the cull channel or compost; an unmanaged cull lot is levied; a sound lot still sells normally.
- Priority: P2 - the cull boundary is half-wired.

### K21. Advisory helpers and dead branches remain published (2M 4L; 6 findings across 6 audits)
- Root cause: helpers with no production caller, or branches unreachable from their only caller, remain exported, so reads imply value paths that do not exist.
- Modules/files: power-system.ts, authority-map.ts, specialty-contracts.ts, registry-livestock.ts, observe-alerts.ts, waste-system.ts, direct-channels.ts.
- Representative findings: `39-specialty-contract#M2` - `specialtyContractDeadlines` is dead and duplicated; `54-net-metering#F4` - `creditStandalonePowerSurplus` is a published helper with no caller; `38-direct-channel#L4` - The -8 unfulfilled standing branch is dead code; `45-cull-cow-sale#M3` - `cullQuoteForHerd` ignores its state argument.
- Fix sketch: remove or wire each helper/branch; keep `authority-map.ts` honest.
- Acceptance: no `advisory-no-caller` entry remains for these symbols; behavior of live paths is unchanged.
- Priority: P2 - misleading surface, no value path.

### K22. Deadstock clock and sale gate use different severity records (2L; 2 findings across 1 audit)
- Root cause: the Night waste inspection judges deadstock at a fixed 0.5 carcass severity while disposal clocks use herd condition, and the sale gate reads individual records instead of outstanding death movements.
- Modules/files: waste-system.ts, livestock-husbandry.ts, livestock-sale-gate.ts, livestock-cohorts.ts.
- Representative findings: `47-deadstock-versus-cull#FB-47-02` - Night waste inspection uses a fixed 0.5 carcass severity; `47-deadstock-versus-cull#FB-47-03` - Deadstock sale gate reads individual records only.
- Fix sketch: compute `deadStockConditionSeverity` per herd in the inspection loop; block sale when `staleDisposalClock(herd, clockOrdinal)` is non-null.
- Acceptance: a high-severity carcass is not charged before its condition-derived deadline; a movement-only death past deadline blocks sale; a healthy carcass keeps 48 h.
- Priority: P2 - robustness and fairness, no mint.

### K23. Livestock-product species map is not the inverse of the weaned map (1M; 1 finding across 1 audit)
- Root cause: `speciesIdsForLivestockProduct` is a hand-written reverse map that omits dairy_cow although `weanedSaleProductId('dairy_cow')` returns beef-calf.
- Modules/files: registry-livestock-sales.ts, livestock-growth.ts.
- Representative findings: `46-calf-piglet-product#FB-46-01` - Beef-calf reverse species mapping excludes dairy_cow.
- Fix sketch: derive species from every forward match; prefer the lot's persisted `origin.herdId` when resolving the pickup herd.
- Acceptance: a dairy-origin beef-calf lot uses the dairy herd's welfare score and stamps the dairy pickup herd; beef beef-calf and swine piglet resolve exactly as today.
- Priority: P2 - wrong herd attribution for one product path.

## Cross-cutting root causes
- Split authorities - the same economic quantity is computed independently by readout, settlement, NAV and standing code: K2, K3, K9, K11, K13, K16, K17, K18.
- The Night pass is the only reconciler - sale and disposal paths leave derived state stale: K14, K16, K22.
- Open argument schemas with `ignoredArgs` echoes instead of validation: K10.
- Gates validate presence (id/string/undefined) instead of evidence: K1, K5, K6, K20.
- Engine literals without catalog provenance or calibration bands: K12, K19.

## Backlog overlap hints
- Machinery and asset sales - likely overlaps CORE_BACKLOG modules: machinery, machinery-repair, scoring.
- Market/direct/contract sales - likely overlaps CORE_BACKLOG modules: markets, market-system, market-rhythm, programs, leases.
- Energy and power - likely overlaps CORE_BACKLOG modules: power-system, storage-logistics, water-rights.
- Flowers and value-added - likely overlaps CORE_BACKLOG modules: flower-enterprise, value-added-processing, observe.
- Livestock sales/auctions - likely overlaps CORE_BACKLOG modules: livestock-husbandry, livestock-health, labour-system, manure-management, contractor-capacity.

## Context notes
- Richest audits: 38, 39, 40 and 45 (12-14 findings each); 54-57 add informational items worth reading.
- Id formats differ per report (C37-xx, H/M/L, FB-xx, F1..F6); exact ids preserved above for representatives.
- Duplicates across audits: 40 H1 and 39 M1 are the same malting receipt defect; 38 H2 and 59 F3 are the same livestock premium defect; 48-02 and 50-03 duplicate `sell_machine`.
- Retractions/expected findings: 60 F6 retracts the suspected missing flower-cull grade; 58 F5 and 54 N1/N2 are informational.
- Needs owner decision: auction reserve visibility and sealed-vs-open design (43 H2, 49-02, 49-03, 52-02), auction-vs-direct haircut spread (49-02), per-site energy divestiture (53-02), delete-vs-wire electricity row (54 F1), flat contract vs mass-based biogas (55 F1).
- All 24 audits are source-only: no runtime probe was run, so none of the above is a re-probed observation.
