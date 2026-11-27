# Marketing channels

Specialty contracts, direct sales, forward contracts, ecosystem credits, and elevator logistics convert crops into revenue.

Each channel trades price for constraint: identity preservation, labor, delivery timing, or verification. See [[events-markets#Markets and prices]] for spot pricing and [[finance#Ledger]] for posting.

Forward, HTA, basis and ecosystem enrollments are chosen before harvest; spot, direct and elevator sales settle at delivery. Every path prices from engine state: forward floors and basis spreads are clamped, identity-preserved premiums are capped, advice-driven price shifts are bounded, and a failed grade reduces payable cash rather than just relabelling the lot. [[events-markets#Contracts and futures]] describes the instruments; this page describes the settlement constraints that keep them from minting money.

Failures are part of the contract: a channel returns a specific code such as `NO_SUCH_LOT`, `NON_BUSHEL_LOT` or `STALE_ADVICE` instead of a generic error, so an agent can correct the lot, unit or reference and retry without guessing what went wrong.

## Specialty contracts

Identity-preserved and specialty contracts pay premiums but require cleanout, isolation, and tolerance compliance.

[[src/farmbench/engine/specialty-contracts.ts#contractSettlementCents]] settles delivery and [[src/farmbench/engine/specialty-contracts.ts#ipPremiumCents]] prices identity preservation. [[src/farmbench/engine/specialty-contracts.ts#cleanoutComplete]] and [[src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet]] gate acceptance.

Settlement clamps any caller discount through [[src/farmbench/engine/specialty-contracts.ts#clampSpecialtyDiscountCents]] to [[src/farmbench/engine/specialty-contracts.ts#MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU]] (40 cents/bu), so a discount cannot erase the whole gross. `ipPremiumCents` pays `quantityBu × premiumCentsPerBu`, with the published ceiling [[src/farmbench/engine/market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU]] of 500 cents/bu. Cleanout is not self-certifying: [[src/farmbench/engine/specialty-contracts.ts#cleanoutHoursRequired]] demands 2 hours per machine plus 1 per bin, and an unevidenced 0/0 log is `no_evidence`, not `met`. Isolation is [[src/farmbench/engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M]] (50 m) and the off-type tolerance is [[src/farmbench/engine/specialty-contracts.ts#OFF_TYPE_TOLERANCE_PCT]] (2%); a failed lot is downgraded and priced at commodity less [[src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents]]' 40-cent discount. See [[compliance-trade#Specialty contracts and identity preservation]].

Acceptance is an AND gate: cleanout evidence, isolation distance and sampled off-type share are independent, so a premium quote alone never pays a nonconforming lot. [[src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade]] appends `_downgraded` to the grade; that label is not a published table entry, so pricing falls through to [[src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT]] (5%) instead of the conforming grade's rate, and a failed lot's 40-cent discount applies only inside the published specialty band. Settlement rounds `quantity × price` before subtracting the clamped discount, keeping cents integral.

## Direct channels

Direct, CSA, and food-hub sales trade price premiums for labor and standing constraints.

[[src/farmbench/engine/direct-channels.ts#directPremiumPct]] prices the premium and [[src/farmbench/engine/direct-channels.ts#directSalePriceCents]] computes sale value. [[src/farmbench/engine/direct-channels.ts#directCapacityRemaining]] caps volume, and [[src/farmbench/engine/direct-channels.ts#directLabourCostCents]] charges labor. Standing is adjusted by [[src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta]] and [[src/farmbench/engine/direct-channels.ts#directStandingDelta]] and bounded by [[src/farmbench/engine/direct-channels.ts#clampStanding]].

The premium is the headline percentage scaled by standing/100, so a buyer with poor reliability pays less; `directSalePriceCents` requires positive whole cents and rounds the result. Labour is charged at [[src/farmbench/engine/direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR]] (1,800 cents/hour, i.e. $18/h) times minutes/60. Standing deltas are +2 on-time, -2 late and -8 unfulfilled for a direct order, or +2 and `-min(15, 5 + ceil(daysLate))` for an elevator window, then clamped to 0..100. [[src/farmbench/engine/direct-channels.ts#directDeliveryOutcome]] derives lateness from the persisted `delivery_miss:<channelId>` marker and past-due bookings — a caller flag cannot manufacture an on-time delivery. [[src/farmbench/engine/direct-channels.ts#channelSaleUnit]] resolves per-crop units (pounds for oilseed buyers, bunches for florists) before the bushel default, and [[src/farmbench/engine/direct-channels.ts#directSalesCounterKey]] keeps the sale writer and channel reader counting the same `channel:crop:unit` bucket.

## Forward contracts and collections

Forward offers lock price with premiums, shortfall penalties, and buyer-default risk.

[[src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS]] sets the premium and [[src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents]] quotes offers. [[src/farmbench/engine/marketing-contracts.ts#signForwardContract]] clamps caller floors and basis spreads to [[src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS]] and reports ignored arguments, so a caller cannot set an unbounded payable price. [[src/farmbench/engine/marketing-contracts.ts#settleDueCollections]] collects receivables, with [[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT]] pricing a permanent default loss at the published [[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_COLLECTION_RECOVERY_PCT]] recovery rate. [[src/farmbench/engine/marketing-contracts.ts#FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT]] and [[src/farmbench/engine/marketing-contracts.ts#MIN_PRICE_FEE_BPS]] price shortfall and cap minimum-price signing fees, [[src/farmbench/engine/marketing-contracts.ts#contractRollOutcome]] and [[src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome]] ignore out-of-band fee overrides, and [[src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey]] plus [[src/farmbench/engine/marketing-contracts.ts#clearBuyerDefaultMarkers]] track default markers written by settlement. Scale shrink counts only against revenue, not shortfall; a shortfall books a real [[src/farmbench/engine/ledger.ts#postLedgerEntry|accounts_payable]] buyback and a lien item. Calibrated Plan 29 fee bands for HTA locks/rolls/shortfalls, basis, minimum-price premium/service and deferred-pay storage live in [[src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS]], with [[src/farmbench/engine/marketing-contracts.ts#DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU]] using the roll-band midpoint; exchange-traded brokerage stays out of scope. Appeals are gated by [[src/farmbench/engine/marketing-contracts.ts#appealEvidenceSatisfied]] and restore the priced hit through [[src/farmbench/engine/marketing-contracts.ts#restoreDefaultReputation]]; [[src/farmbench/engine/marketing-contracts.ts#fileForceMajeureRecord]] writes the force-majeure state that relief claims read.

## Advice-led spot decisions

Paid analyst signals are bounded decision inputs on the spot sale, not memo-only labels.

[[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]] stages a lag-delayed request and returns its immediate observation as explicitly provisional and non-decision-usable; only the delivered `signalRef` resolves through [[src/farmbench/engine/market-advice.ts#adviceSaleDecision]]. [[src/farmbench/engine/market-advice.ts#advanceAdviceNight]] re-derives the delivered band with the captured fidelity and retains concurrent signals in a bounded map ([[src/farmbench/engine/market-advice.ts#MAX_DELIVERED_ADVICE_SIGNALS]]), so one slower read cannot overwrite another. [[src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS]] publishes the ceiling that [[src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier]] applies inside [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]]: a fresh persisted price signal shifts the engine quote, while stale, forged, or non-price references never move settlement.

The bounds are 24 pending requests ([[src/farmbench/engine/market-advice.ts#MAX_PENDING_ADVICE]]) and 24 delivered signals, with [[src/farmbench/engine/market-advice.ts#ADVICE_SIGNAL_FRESHNESS_DAYS]] of 3 days before a signal is `STALE_ADVICE`. `advanceAdviceNight` resolves only requests due on or before the current day and derives each observation from real engine truth through [[src/farmbench/engine/market-advice.ts#adviceTopicTruth]] — price, yield, basis, HTA, options, supply shock or buyer reputation — using noise captured at request time, never a caller value. The cap is [[src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS]] = 100 bps (1%); non-price topics return a multiplier of 1. `sell_spot` passes only the reference, rejects `UNKNOWN_ID`/`STALE_ADVICE` before any cash moves, and echoes the applied signal in the ledger memo via [[src/farmbench/engine/market-advice.ts#adviceSaleMemo]]. See [[information-programs#Advice and rumours]].

## Marketing plans

Marketing plans and forecast submissions record intent and measure forecast accuracy.

[[src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord]] stores a plan and [[src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan]] scores it. [[src/farmbench/engine/marketing-plan.ts#createForecastSubmission]] captures price forecasts for later error analysis.

A plan accepts at most [[src/farmbench/engine/marketing-plan.ts#MARKETING_PLAN_MAX_CROPS]] (15) unique crops, [[src/farmbench/engine/marketing-plan.ts#MARKETING_PLAN_NOTES_LIMIT]] (1,000) note characters, and a strategy in `spot`/`forward`/`hta`/`basis`/`mixed`; each revision increments monotonically from the previous plan. `evaluateMarketingPlan` scores acreage match at 65%, sale-share sanity at 20% and strategy coherence at 15%, multiplies by 0.9 for a plan from a prior year, and grades coherent ≥80, partial ≥55, stale ≥30 and contradictory below that. `createForecastSubmission` rejects past target dates and out-of-range weather/price values; [[src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport]] scores verified submissions with MAE, RMSE, bias and Brier against deterministic weather and replayed market closes, bounded by [[src/farmbench/engine/marketing-plan.ts#PRICE_HISTORY_MAX_DAYS]] (3,650 days). The read tool keeps the newest [[src/farmbench/engine/marketing-plan.ts#FORECAST_SUBMISSION_LIMIT]] (500) submissions. Plans are intent records, not settlement authority.

[[src/farmbench/engine/marketing-plan.ts#normalizeMarketingPlanCrop]] rejects zero or negative acres, percentages above 100 and non-positive target prices, so a plan cannot claim to sell more than it grows. Forecast values are validated per variable: price needs a crop subject, rain probability is 0..100, temperatures are -80..70 C and precipitation is 0..500 mm. Verification scores only submissions whose target day has passed and whose subject has a published price profile; pending forecasts are reported, never guessed.

## Ecosystem markets

Carbon, water, and biodiversity programs enroll land for credits with verification and clawback.

[[src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible]] gates enrollment and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits]] computes credits. [[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits]] issues credits after the practice and evidence checks pass, and [[src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR]] sets rates. [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents]] and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemRegistryFeeCents]] settle cash, [[src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback]] recovers early exits, [[src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords]] retires old records, and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents]] carries credit value into NAV.

Rates are 0.35 carbon, 12 water-quality, 1 biodiversity and 8 nitrogen credits per acre-year, reduced by measurement uncertainty; the catalog contract term can be shortened to [[src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS]] (one year) so settlement is reachable in a season. Eligibility requires the program's exact practice and crop id. [[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState]] is the integrity path — evidence must resolve to a real field and filed operations — while the one-year helper allows only one verification per crop year. Permanence breach claws back twice the paid amount; a reversal claws back the declared percentage. `ecosystemNavCents` counts only verified records, net of the registry fee, and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemPendingClawbackCents]] projects liability without mutating state.

## Elevator and freight

Grain handling adds scale tickets, drying, freight, queue time, and moisture dockage.

Settlement receipts use a state-derived replay key: [[src/farmbench/engine/elevator.ts#elevatorSettlementTicketId]] is persisted as one row per payment and a retry echoing either the lot or the receipt id is refused before any ledger write. [[src/farmbench/engine/buyer-standing.ts#buyerStandingKey]] binds the named elevator-staff contact to the elevator standing authority, so buyer negotiations read the reputation that real sales move.

[[src/farmbench/engine/elevator.ts#ScaleTicket]] records delivery and [[src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS]] sizes loads. [[src/farmbench/engine/elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM]] prices hauling, while [[src/farmbench/engine/drying.ts#estimateDrying]] and [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]] handle moisture. [[src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP]] and [[src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU]] bound throughput and fees. Each ranked buyer now owns a distinct receiving key at [[src/farmbench/tools/registry/logistics.ts#canonicalDeliveryDest]] with its own band from [[src/farmbench/catalog/data/grain-handling/receiving.json]] via [[src/farmbench/tools/registry/logistics.ts#receivingCapacityBu]]; [[src/farmbench/tools/registry/logistics.ts#remainingReceivingBu]] and [[src/farmbench/tools/registry/logistics.ts#receivingDestinationCapacities]] expose the free capacity per destination in `get_elevator_matrix`, so a second truck can route to a receiver that is not full; [[src/farmbench/tools/registry/logistics.ts#haulDistanceKm]] and [[src/farmbench/tools/registry/logistics.ts#rankHaulDestinations]] rank a destination; [[src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking]] is an advisory helper with no registered tool, so the live capability is `haul_load`, `schedule_delivery`, or `sell_spot` with `scheduleHaul:true`. The live elevator settlement path uses [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] to price a load; [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]] is an advisory published calculator with no internal caller (the numeric overload is the legacy formula and the ticket overload delegates to the canonical line items); the live grade discount is the rate-based [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] (the table helper in `elevator.ts` remains a published legacy lookup, not the settlement path), with [[src/farmbench/engine/elevator.ts#elevatorMoistureDisposition]] for wet grain and [[src/farmbench/engine/elevator.ts#inspectionDefectReveal]] for defects. [[src/farmbench/engine/elevator.ts#elevatorQueueThroughput]] and [[src/farmbench/engine/elevator.ts#elevatorQueueWaitHours]] bound delivery, and [[src/farmbench/engine/elevator.ts#selectElevatorBuyer]] chooses among [[src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives]]. [[src/farmbench/engine/elevator.ts#harvestIntakeCeiling]] is advisory too: a published harvest-outruns-drying ceiling over dryer rate, elevator intake and free wet-bin space that has no production caller and does not gate work-order activation.

## Input market quote derivation

Input quotes are derived from catalog policies, live stock and active supply shocks rather than caller prices.

The two helpers in [[src/farmbench/tools/registry/market-input-quote.ts]] feed the input-market read tool: one builds the per-product quote and the other resolves a scheduled delivery's ETA. They are pure projections over state and catalog data; see [[marketing-channels#Input market read extras]] for the read-side extras returned by the same read path.

Both helpers mutate nothing: an agent sees shop prices and arrivals that the engine derives from the same state the order path uses, so a caller cannot quote a private price or conjure stock. The quote also reports `shockIds`, `strikeExposure` and `priceShockEvents` so the agent can explain *why* a price moved instead of guessing.

An agent can call these helpers repeatedly to reprice after a supply shock or a delivered order without changing stock, watermarks or cash: the order path alone mutates state, and it applies the same capped stock and shock rules through the engine. The ETA shown beside a quote therefore comes from the identical scheduled items that produced `inTransit`, not from a second clock.

### Product quote

The quote layers shock multipliers, macro adjustment, rationing and bulk discounts onto the catalog base price.

[[src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote]] resolves the supplier by `product.supplier_id`, applies [[src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier]] to `base_price.amount_cents` and then [[src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents]] with the product's `price_index` and `commodityMovePct`. Availability comes from [[src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS]] via [[src/farmbench/engine/input-market.ts#supplierOrderFill]], [[src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct]] and [[src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity]], with substitutes from [[src/farmbench/engine/supply-shocks.ts#supplyShockSubstitutes]]; the largest supplier bulk-discount tier whose `minimum_units` fits the available quantity is priced through [[src/farmbench/engine/input-market.ts#bulkDiscountCents]]. The returned quote includes unit price, multiplier, rounded `commodityMovePct`, discounts, `capUnits`, `onHand`, `inTransit`, the earliest `etaDay`/`etaYearIndex`/`etaTick`, `available`, rationing, substitutes, strike exposure, price-shock events and the ids of active shocks in the product's category.

`supplyShockPriceMultiplier` multiplies only active shocks in the product's category (and product-filtered records) and floors the result at 1, so a shock can raise but never discount a price. `macroAdjustedUnitPriceCents` applies the index's commodity/energy betas and floors at 1 cent; an unknown index passes through unchanged. Category caps run from 500 units of `soil_amendment` to 20,000,000 seed units and exist so only bulk forward buys can trigger a partial fill, never routine orders. `supplyShockRationingPct` takes the tightest active cap, and substitutes recover 50% of the shortfall by default. Discounts are basis points divided by 10,000, selected from the highest qualifying tier. See [[events-markets#Supply shocks and competitors]].

### Scheduled input ETA

A scheduled input delivery becomes an ETA only when its due date is a well-formed day in a valid year.

[[src/farmbench/tools/registry/market-input-quote.ts#scheduledInputEta]] returns `null` unless `dueYearIndex` (defaulting to the current year) is a non-negative safe integer and `dueDay` is an integer from 1 to 365; otherwise it returns `etaDay`, `etaYearIndex` and `etaTick` from [[src/farmbench/engine/input-market.ts#inputDeliveryEtaTick]]. The quote handler keeps the earliest valid ETA among `input_delivery` items for the product and ignores malformed ones.

`inputDeliveryEtaTick` places the arrival at the morning tick of the due day: `dueYearIndex × TICKS_PER_CROP_YEAR + (dueDay − 1) × PHASES_PER_DAY`. The strict date guard is what keeps a malformed scheduled item from reporting a tick that cannot occur; if every item is malformed the quote simply reports `etaTick: null` rather than inventing a delivery.

The ETA is informational: the engine applies the delivery itself when that tick arrives, and a morning tick missed by a skipped day is caught up with a revised-ETA notice rather than stranding the order. Reporting `null` for malformed items keeps the quote honest — an agent cannot plan around a delivery date that will never be honoured.

## Input market read extras

Read-side extras report in-transit exposure, seed alerts and the published refuge terms.

[[src/farmbench/tools/registry/market-input-read.ts]] is a thin projection used by the input-market read tool, layering refuge obligations on top of the engine's existing observation.

It is a 28-line module with no mutation and no settlement authority: it returns exactly the engine's in-transit cash, scheduled-order count and seed alerts, plus two published constants the agent must honour when ordering seed. The engine observation itself is owned by [[src/farmbench/engine/input-market.ts#inputMarketObservation]]; see [[marketing-channels#Input market read extras#In-transit exposure and refuge terms]] for its contents.

The module deliberately owns no pricing logic: it forwards the engine observation unchanged and appends two constants. That keeps one source of truth for in-transit cash and seed alerts, so a read tool cannot report a different shortage from the one the plant gate enforces. [[marketing-channels#Input market quote derivation#Product quote]] covers the priced side of the same read path. Keeping this projection tiny gives the refuge rule one place to change.

### In-transit exposure and refuge terms

The extras combine engine observation with the refuge constants an agent must honour.

[[src/farmbench/tools/registry/market-input-read.ts#inputMarketExtras]] spreads [[src/farmbench/engine/input-market.ts#inputMarketObservation]] — exposing `inputOrdersInTransitCents`, `scheduledInputOrders` and `seedShortageAlerts` — and adds `refugeTerms` with `requiredRefugePct` from [[src/farmbench/engine/input-market.ts#REQUIRED_REFUGE_PCT]] and `enablingTool` from [[src/farmbench/engine/input-market.ts#REFUGE_ENABLING_TOOL]]. See [[marketing-channels#Input market quote derivation]] for the per-product quote returned by the same read path.

The refuge share is 20% and the enabling tool is `order_input`; the constant is intentionally a literal here to avoid an initialization cycle with `specialty-contracts.REFUGE_REQUIRED_PCT`. `inputMarketObservation` sums `amountCents` over scheduled `input_delivery` items for prepaid cash, counts those items, and emits one `SEED_INVENTORY_SHORTAGE` alert per active plant work order whose seed need exceeds real inventory. A missed plant order is therefore visible before the day is lost, and every alert names the tool that can fix it.

Each alert carries `workOrderId`, `productId`, required and available quantities and `enablingTool: order_input`, so the agent can repair the shortage in one step rather than guessing which seed to buy. The 20% refuge share is disclosed here for refuge-requiring programmes; it is a published obligation the agent must honour when ordering, not a hidden adjustment applied by the sale path.

## Unit-aware crop sale routing

Crop sale routing chooses channels that can physically accept the lot's unit.

Bushel grain can reach the elevator, while weight-unit lots such as roots, hay and produce must use spot or direct channels because `haul_load` refuses non-`bu` lots. See [[marketing-channels#Elevator and freight]] for the receiving path.

The shared gate is [[src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock]], which returns [[src/farmbench/engine/market-sale-paths.ts#NON_BUSHEL_LOT_CODE]] for flower or ornamental lots with [[src/farmbench/engine/market-sale-paths.ts#BUSHEL_ONLY_UNIT]] as the expected unit. It is fail-closed and reused by spot, limit, futures, drying and insurance paths, so a bunch can never be read as a bushel or a ton by an outlet that forgot its own unit check.

The redirect is advisory only: it executes no sale and mutates no inventory, and it returns `OK` with a spot/direct suggestion even when there are no lots, leaving the final unit check to the sale tool. That is why a root-weight lot must not be sent to `settle_elevator` — the elevator reads per-bushel line items and would misprice a ton or a bunch.

### Crop sale redirect

The redirect reports the lot the caller named and the sale tools that accept its unit.

[[src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor]] filters inventory to the product, and returns `NO_SUCH_LOT` with `sell_spot`/`sell_direct` when a named `lotId` does not exist for that product. Otherwise it reads the unit from the named lot or the first lot and asks [[src/farmbench/engine/application-constraints.ts#rootAwareSaleRedirect]] for a root-aware redirect: a root-specific redirect is extended with `sell_direct`, an all-bushel set routes to `sell_spot` and `settle_elevator`, and everything else routes to `sell_spot` and `sell_direct`. The [[src/farmbench/tools/registry/market-sale-redirect.ts#CropSaleRedirect]] shape carries `code`, `product`, `reason`, `redirect` and optional `lotId`/`unit`.

[[src/farmbench/engine/application-constraints.ts#isRootWeightLot]] recognizes root crops in weight units, so `rootAwareSaleRedirect` returns `['sell_spot']` only for those and `null` for everything else. With no lots at all, the helper returns `OK` and a spot/direct redirect, letting the agent discover the unit mismatch from the sale tool rather than a stale inventory read. The payload echoes the caller's named `lotId` on failure so the agent can correct the reference instead of re-selling a different lot.
