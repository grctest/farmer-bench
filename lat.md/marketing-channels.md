# Marketing channels

Specialty contracts, direct sales, forward contracts, ecosystem credits, and elevator logistics convert crops into revenue.

Each channel trades price for constraint: identity preservation, labor, delivery timing, or verification. See [[events-markets#Markets and prices]] for spot pricing and [[finance#Ledger]] for posting.

## Specialty contracts

Identity-preserved and specialty contracts pay premiums but require cleanout, isolation, and tolerance compliance.

[[src/farmbench/engine/specialty-contracts.ts#contractSettlementCents]] settles delivery and [[src/farmbench/engine/specialty-contracts.ts#ipPremiumCents]] prices identity preservation. [[src/farmbench/engine/specialty-contracts.ts#cleanoutComplete]] and [[src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet]] gate acceptance.

## Direct channels

Direct, CSA, and food-hub sales trade price premiums for labor and standing constraints.

[[src/farmbench/engine/direct-channels.ts#directPremiumPct]] prices the premium and [[src/farmbench/engine/direct-channels.ts#directSalePriceCents]] computes sale value. [[src/farmbench/engine/direct-channels.ts#directCapacityRemaining]] caps volume, and [[src/farmbench/engine/direct-channels.ts#directLabourCostCents]] charges labor. Standing is adjusted by [[src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta]] and [[src/farmbench/engine/direct-channels.ts#directStandingDelta]] and bounded by [[src/farmbench/engine/direct-channels.ts#clampStanding]].

## Forward contracts and collections

Forward offers lock price with premiums, shortfall penalties, and buyer-default risk.

[[src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS]] sets the premium and [[src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents]] quotes offers. [[src/farmbench/engine/marketing-contracts.ts#signForwardContract]] clamps caller floors and basis spreads to [[src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS]] and reports ignored arguments, so a caller cannot set an unbounded payable price. [[src/farmbench/engine/marketing-contracts.ts#settleDueCollections]] collects receivables, with [[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT]] pricing a permanent default loss at the published [[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT]] recovery rate. [[src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT]] and [[src/farmbench/engine/marketing-contracts.ts#MIN_PRICE_FEE_BPS]] price shortfall and cap minimum-price signing fees, [[src/farmbench/engine/marketing-contracts.ts#contractRollOutcome]] and [[src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome]] ignore out-of-band fee overrides, and [[src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey]] plus [[src/farmbench/engine/marketing-contracts.ts#clearBuyerDefaultMarkers]] track default markers written by settlement. Scale shrink counts only against revenue, not shortfall; a shortfall books a real [[src/farmbench/engine/ledger.ts#postLedgerEntry|accounts_payable]] buyback and a lien item. Calibrated Plan 29 fee bands for HTA locks/rolls/shortfalls, basis, minimum-price premium/service and deferred-pay storage live in [[src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS]], with [[src/farmbench/engine/marketing-contracts.ts#DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU]] using the roll-band midpoint; exchange-traded brokerage stays out of scope. Appeals are gated by [[src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied]] and restore the priced hit through [[src/farmbench/engine/marketing-contracts.ts#restoreDefaultReputation]]; [[src/farmbench/engine/marketing-contracts.ts#fileForceMajeureRecord]] writes the force-majeure state that relief claims read.

## Advice-led spot decisions

Paid analyst signals are bounded decision inputs on the spot sale, not memo-only labels.

[[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]] stages a lag-delayed request and returns its immediate observation as explicitly provisional and non-decision-usable; only the delivered `signalRef` resolves through [[src/farmbench/engine/market-advice.ts#adviceSaleDecision]]. [[src/farmbench/engine/market-advice.ts#advanceAdviceNight]] re-derives the delivered band with the captured fidelity and retains concurrent signals in a bounded map ([[src/farmbench/engine/market-advice.ts#MAX_DELIVERED_ADVICE_SIGNALS]]), so one slower read cannot overwrite another. [[src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS]] publishes the ceiling that [[src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier]] applies inside [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]]: a fresh persisted price signal shifts the engine quote, while stale, forged, or non-price references never move settlement.

## Marketing plans

Marketing plans and forecast submissions record intent and measure forecast accuracy.

[[src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord]] stores a plan and [[src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan]] scores it. [[src/farmbench/engine/marketing-plan.ts#createForecastSubmission]] captures price forecasts for later error analysis.

## Ecosystem markets

Carbon, water, and biodiversity programs enroll land for credits with verification and clawback.

[[src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible]] gates enrollment and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits]] computes credits. [[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits]] checks permanence, and [[src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR]] sets rates. [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents]] and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemRegistryFeeCents]] settle cash, [[src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback]] recovers early exits, [[src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords]] retires old records, and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents]] carries credit value into NAV.

## Elevator and freight

Grain handling adds scale tickets, drying, freight, queue time, and moisture dockage.

Settlement receipts use a state-derived replay key: [[src/farmbench/engine/elevator.ts#elevatorSettlementTicketId]] is persisted as one row per payment and a retry echoing either the lot or the receipt id is refused before any ledger write. [[src/farmbench/engine/buyer-standing.ts#buyerStandingKey]] binds the named elevator-staff contact to the elevator standing authority, so buyer negotiations read the reputation that real sales move.

[[src/farmbench/engine/elevator.ts#ScaleTicket]] records delivery and [[src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS]] sizes loads. [[src/farmbench/engine/elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM]] prices hauling, while [[src/farmbench/engine/drying.ts#estimateDrying]] and [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]] handle moisture. [[src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP]] and [[src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU]] bound throughput and fees. Each ranked buyer now owns a distinct receiving key at [[src/farmbench/tools/registry/logistics.ts#canonicalDeliveryDest]] with its own band from [[src/farmbench/catalog/data/grain-handling/receiving.json]] via [[src/farmbench/tools/registry/logistics.ts#receivingCapacityBu]]; [[src/farmbench/tools/registry/logistics.ts#remainingReceivingBu]] and [[src/farmbench/tools/registry/logistics.ts#receivingDestinationCapacities]] expose the free capacity per destination in `get_elevator_matrix`, so a second truck can route to a receiver that is not full; [[src/farmbench/tools/registry/logistics.ts#haulDistanceKm]] and [[src/farmbench/tools/registry/logistics.ts#rankHaulDestinations]] rank a destination; [[src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking]] is an advisory helper with no registered tool, so the live capability is `haul_load`, `schedule_delivery`, or `sell_spot` with `scheduleHaul:true`. The live elevator settlement path uses [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] to price a load; [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]] is an advisory published calculator with no internal caller (the numeric overload is the legacy formula and the ticket overload delegates to the canonical line items); the live grade discount is the rate-based [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] (the table helper in `elevator.ts` remains a published legacy lookup, not the settlement path), with [[src/farmbench/engine/elevator.ts#elevatorMoistureDisposition]] for wet grain and [[src/farmbench/engine/elevator.ts#inspectionDefectReveal]] for defects. [[src/farmbench/engine/elevator.ts#elevatorQueueThroughput]] and [[src/farmbench/engine/elevator.ts#elevatorQueueWaitHours]] bound delivery, and [[src/farmbench/engine/elevator.ts#selectElevatorBuyer]] chooses among [[src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives]]. [[src/farmbench/engine/elevator.ts#harvestIntakeCeiling]] is advisory too: a published harvest-outruns-drying ceiling over dryer rate, elevator intake and free wet-bin space that has no production caller and does not gate work-order activation.

## Input market quote derivation

Input quotes are derived from catalog policies, live stock and active supply shocks rather than caller prices.

The two helpers in [[src/farmbench/tools/registry/market-input-quote.ts]] feed the input-market read tool: one builds the per-product quote and the other resolves a scheduled delivery's ETA. They are pure projections over state and catalog data; see [[marketing-channels#Input market read extras]] for the read-side extras returned by the same read path.

### Product quote

The quote layers shock multipliers, macro adjustment, rationing and bulk discounts onto the catalog base price.

[[src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote]] resolves the supplier by `product.supplier_id`, applies [[src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier]] to `base_price.amount_cents` and then [[src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents]] with the product's `price_index` and `commodityMovePct`. Availability comes from [[src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS]] via [[src/farmbench/engine/input-market.ts#supplierOrderFill]], [[src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct]] and [[src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity]], with substitutes from [[src/farmbench/engine/supply-shocks.ts#supplyShockSubstitutes]]; the largest supplier bulk-discount tier whose `minimum_units` fits the available quantity is priced through [[src/farmbench/engine/input-market.ts#bulkDiscountCents]]. The returned quote includes unit price, multiplier, rounded `commodityMovePct`, discounts, `capUnits`, `onHand`, `inTransit`, the earliest `etaDay`/`etaYearIndex`/`etaTick`, `available`, rationing, substitutes, strike exposure, price-shock events and the ids of active shocks in the product's category.

### Scheduled input ETA

A scheduled input delivery becomes an ETA only when its due date is a well-formed day in a valid year.

[[src/farmbench/tools/registry/market-input-quote.ts#scheduledInputEta]] returns `null` unless `dueYearIndex` (defaulting to the current year) is a non-negative safe integer and `dueDay` is an integer from 1 to 365; otherwise it returns `etaDay`, `etaYearIndex` and `etaTick` from [[src/farmbench/engine/input-market.ts#inputDeliveryEtaTick]]. The quote handler keeps the earliest valid ETA among `input_delivery` items for the product and ignores malformed ones.

## Input market read extras

Read-side extras report in-transit exposure, seed alerts and the published refuge terms.

[[src/farmbench/tools/registry/market-input-read.ts]] is a thin projection used by the input-market read tool, layering refuge obligations on top of the engine's existing observation.

### In-transit exposure and refuge terms

The extras combine engine observation with the refuge constants an agent must honour.

[[src/farmbench/tools/registry/market-input-read.ts#inputMarketExtras]] spreads [[src/farmbench/engine/input-market.ts#inputMarketObservation]] — exposing `inputOrdersInTransitCents`, `scheduledInputOrders` and `seedShortageAlerts` — and adds `refugeTerms` with `requiredRefugePct` from [[src/farmbench/engine/input-market.ts#REQUIRED_REFUGE_PCT]] and `enablingTool` from [[src/farmbench/engine/input-market.ts#REFUGE_ENABLING_TOOL]]. See [[marketing-channels#Input market quote derivation]] for the per-product quote returned by the same read path.

## Unit-aware crop sale routing

Crop sale routing chooses channels that can physically accept the lot's unit.

Bushel grain can reach the elevator, while weight-unit lots such as roots, hay and produce must use spot or direct channels because `haul_load` refuses non-`bu` lots. See [[marketing-channels#Elevator and freight]] for the receiving path.

### Crop sale redirect

The redirect reports the lot the caller named and the sale tools that accept its unit.

[[src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor]] filters inventory to the product, and returns `NO_SUCH_LOT` with `sell_spot`/`sell_direct` when a named `lotId` does not exist for that product. Otherwise it reads the unit from the named lot or the first lot and asks [[src/farmbench/engine/application-constraints.ts#rootAwareSaleRedirect]] for a root-aware redirect: a root-specific redirect is extended with `sell_direct`, an all-bushel set routes to `sell_spot` and `settle_elevator`, and everything else routes to `sell_spot` and `sell_direct`. The [[src/farmbench/tools/registry/market-sale-redirect.ts#CropSaleRedirect]] shape carries `code`, `product`, `reason`, `redirect` and optional `lotId`/`unit`.
