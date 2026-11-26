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

## Marketing plans

Marketing plans and forecast submissions record intent and measure forecast accuracy.

[[src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord]] stores a plan and [[src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan]] scores it. [[src/farmbench/engine/marketing-plan.ts#createForecastSubmission]] captures price forecasts for later error analysis.

## Ecosystem markets

Carbon, water, and biodiversity programs enroll land for credits with verification and clawback.

[[src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible]] gates enrollment and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits]] computes credits. [[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits]] checks permanence, and [[src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR]] sets rates. [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents]] and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemRegistryFeeCents]] settle cash, [[src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback]] recovers early exits, [[src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecords]] retires old records, and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents]] carries credit value into NAV.

## Elevator and freight

Grain handling adds scale tickets, drying, freight, queue time, and moisture dockage.

[[src/farmbench/engine/elevator.ts#ScaleTicket]] records delivery and [[src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS]] sizes loads. [[src/farmbench/engine/elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM]] prices hauling, while [[src/farmbench/engine/drying.ts#estimateDrying]] and [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]] handle moisture. [[src/farmbench/tools/registry/logistics.ts#ELEVATOR_DAILY_BU_CAP]] and [[src/farmbench/tools/registry/logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU]] bound throughput and fees; [[src/farmbench/tools/registry/logistics.ts#haulDistanceKm]] and [[src/farmbench/tools/registry/logistics.ts#rankHaulDestinations]] rank a destination; [[src/farmbench/tools/registry/logistics.ts#scheduleHaulBooking]] is an advisory helper with no registered tool, so the live capability is `haul_load`, `schedule_delivery`, or `sell_spot` with `scheduleHaul:true`. The live elevator settlement path uses [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] to price a load; [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]] is an advisory published calculator with no internal caller (the numeric overload is the legacy formula and the ticket overload delegates to the canonical line items); the live grade discount is the rate-based [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] (the table helper in `elevator.ts` remains a published legacy lookup, not the settlement path), with [[src/farmbench/engine/elevator.ts#elevatorMoistureDisposition]] for wet grain and [[src/farmbench/engine/elevator.ts#inspectionDefectReveal]] for defects. [[src/farmbench/engine/elevator.ts#elevatorQueueThroughput]] and [[src/farmbench/engine/elevator.ts#elevatorQueueWaitHours]] bound delivery, and [[src/farmbench/engine/elevator.ts#selectElevatorBuyer]] chooses among [[src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives]]. [[src/farmbench/engine/elevator.ts#harvestIntakeCeiling]] is advisory too: a published harvest-outruns-drying ceiling over dryer rate, elevator intake and free wet-bin space that has no production caller and does not gate work-order activation.
