# Marketing channels

Specialty contracts, direct sales, forward contracts, ecosystem credits, and elevator logistics convert crops into revenue.

Each channel trades price for constraint: identity preservation, labor, delivery timing, or verification. See [[events-markets#Markets and prices]] for spot pricing and [[finance#Ledger]] for posting.

## Specialty contracts

Identity-preserved and specialty contracts pay premiums but require cleanout, isolation, and tolerance compliance.

[[src/farmbench/engine/specialty-contracts.ts#contractSettlementCents]] settles delivery and [[src/farmbench/engine/specialty-contracts.ts#ipPremiumCents]] prices identity preservation. [[src/farmbench/engine/specialty-contracts.ts#cleanoutComplete]] and [[src/farmbench/engine/specialty-contracts.ts#offTypeToleranceMet]] gate acceptance.

## Direct channels

Direct, CSA, and food-hub sales trade price premiums for labor and standing constraints.

[[src/farmbench/engine/direct-channels.ts#directPremiumPct]] prices the premium and [[src/farmbench/engine/direct-channels.ts#directSalePriceCents]] computes sale value. [[src/farmbench/engine/direct-channels.ts#directCapacityRemaining]] caps volume, and [[src/farmbench/engine/direct-channels.ts#directLabourCostCents]] charges labor.

## Forward contracts and collections

Forward offers lock price with premiums, shortfall penalties, and buyer-default risk.

[[src/farmbench/engine/marketing-contracts.ts#FORWARD_PREMIUM_BPS]] sets the premium and [[src/farmbench/engine/marketing-contracts.ts#forwardOfferPriceCents]] quotes offers. [[src/farmbench/engine/marketing-contracts.ts#settleDueCollections]] collects receivables, with [[src/farmbench/engine/marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT]] pricing default.

## Marketing plans

Marketing plans and forecast submissions record intent and measure forecast accuracy.

[[src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord]] stores a plan and [[src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan]] scores it. [[src/farmbench/engine/marketing-plan.ts#createForecastSubmission]] captures price forecasts for later error analysis.

## Ecosystem markets

Carbon, water, and biodiversity programs enroll land for credits with verification and clawback.

[[src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible]] gates enrollment and [[src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditUnits]] computes credits. [[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCredits]] checks permanence, and [[src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR]] sets rates.

## Elevator and freight

Grain handling adds scale tickets, drying, freight, queue time, and moisture dockage.

[[src/farmbench/engine/elevator.ts#ScaleTicket]] records delivery and [[src/farmbench/engine/elevator.ts#TRUCK_PAYLOAD_SHORT_TONS]] sizes loads. [[src/farmbench/engine/elevator.ts#PROVISIONAL_FREIGHT_CENTS_PER_KM]] prices hauling, while [[src/farmbench/engine/drying.ts#estimateDrying]] and [[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]] handle moisture.
