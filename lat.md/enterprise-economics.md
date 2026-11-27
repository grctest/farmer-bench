# Enterprise economics

Ancillary income, honey grading, insurance, lending, chains, options, varieties, and soil grading price the farm's edge cases.

These modules add revenue and risk beyond core crops and livestock. See [[finance]] for the ledger and [[marketing-channels]] for sale paths.

## Ancillary income

Off-farm work and ancillary enterprises add capped income with owner-hour conflicts.

[[src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents]] computes income and [[src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents]] caps it per phase. [[src/farmbench/engine/ancillary-income.ts#offFarmWageCents]] prices off-farm work, and [[src/farmbench/engine/ancillary-income.ts#ownerHourConflict]] competes with farm chores. [[src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents]] applies the cap and [[src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard]] stops ancillary income from dominating the score; [[src/farmbench/engine/ancillary-income.ts#customWorkMarginCents]] and [[src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents]] price custom work and lateness. `record_ancillary_income` refuses custom-work income without a completed machine-bound harvest order, via [[src/farmbench/tools/registry/finance.ts#completedHarvestWorkEvidence]] (`NO_WORK_EVIDENCE`); wage-only work still uses owner hours. It enforces the published cap cumulatively within a phase: a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data` rather than as a failure that would roll the posting back. Wage-only work gates on [[src/farmbench/engine/owner-health.ts#ownerAvailableFromState]], so a healthy working owner books income while a genuinely ill, injured, retired or deceased owner gets `OWNER_CAPABILITY_BLOCKED`.

## Apiary quality

Honey grading, extraction labor, forage quality, and buyer channels price pollination side income.

[[src/farmbench/engine/apiary-quality.ts#honeyGrade]] grades honey and [[src/farmbench/engine/apiary-quality.ts#extractionLabour]] prices extraction. [[src/farmbench/engine/apiary-quality.ts#forageIndex]] and [[src/farmbench/engine/apiary-quality.ts#buyerChannelGate]] gate sale, with [[src/farmbench/engine/apiary-quality.ts#HONEY_EXTRACTION_KG_PER_WORKER_DAY]] setting throughput.

## Upkeep, insurance, and lending

Deferred upkeep accrual, insurance premia, and lender covenants price slow-moving obligations.

[[src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual]] accrues neglected upkeep. [[src/farmbench/engine/insurance.ts#insurancePremium]] prices cover, and [[src/farmbench/engine/lender.ts#ADVANCE_RATE_PCT]] plus the operating-line due day define lender terms. Yield history drives guarantees through [[src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory]] and [[src/farmbench/engine/insurance-engine.ts#insuranceSubsidyCents]] shares the premium, while [[src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting]] settles prevented planting. Non-crop policies are encoded and checked by [[src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy]], [[src/farmbench/engine/non-crop-insurance.ts#decodeNonCropPolicy]], and [[src/farmbench/engine/non-crop-insurance.ts#claimNoticeMet]], with [[src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT]] setting the coverage share.

## Chains and sale paths

Lifecycle chains and grade-adjusted sale paths connect production to buyers.

[[src/farmbench/engine/lifecycle-chains.ts#chainSeasonStage]] stages chain obligations and [[src/farmbench/engine/lifecycle-chains.ts#lifecycleChainNotices]] issues notices. [[src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents]] adjusts price for grade. Sale paths now resolve a lot's settled value (`valueCents`, `settledValueFactor`, quality index) and apply an extended grade table, so IP, malting, honey and grade premiums reach cash instead of only NAV or response data; caller-supplied prices cannot override them.

## Options and negotiation

Options add premium-based hedging, and negotiation sessions model bilateral bargaining.

[[src/farmbench/engine/options.ts#optionPremiumCentsPerUnit]] prices options and [[src/farmbench/engine/options.ts#optionMarginCents]] tracks margin. [[src/farmbench/engine/negotiation.ts#createNegotiationSession]] opens bargaining, with [[src/farmbench/engine/negotiation.ts#submitNegotiationOffer]] and [[src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents]] resolving price. Option value splits into [[src/farmbench/engine/options.ts#optionIntrinsicValueCents]] and [[src/farmbench/engine/options.ts#optionTimeValueCents]], [[src/farmbench/engine/options.ts#shouldExerciseOption]] decides exercise, and [[src/farmbench/engine/options.ts#settleOptionPosition]] closes the position. Bargaining rounds use [[src/farmbench/engine/negotiation.ts#openingCounterQuoteCents]] and [[src/farmbench/engine/negotiation.ts#counterQuoteForRound]] against [[src/farmbench/engine/negotiation.ts#seededReservationPriceCents]].

## Varieties and soil grading

Seed varieties and soil classes change yield potential and risk.

[[src/farmbench/engine/varieties.ts#rankVarieties]] ranks choices and [[src/farmbench/engine/varieties.ts#varietiesForCrop]] lists options. [[src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier]] scales yield by class, and [[src/farmbench/engine/soil-grading.ts#compactionUplift]] prices compaction. [[src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT]] pins the class table, [[src/farmbench/engine/soil-grading.ts#LIME_STALE_SEASONS]] ages lime, and [[src/farmbench/engine/soil-grading.ts#stoneDamageProbability]] prices stone damage. Soil-class drag is a fixed per-class ceiling: [[src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier]] stays separate from [[src/farmbench/engine/soil.ts#phQualityFactor]], so liming lifts pH sufficiency but cannot lift a class-B yield ceiling.

## Diversified enterprises

Agritourism, field-to-energy conversion and biogas are this-year profit enterprises with priced capital, labour and obligations.

[[src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS]] publishes seasonal offerings; [[src/farmbench/engine/diversified-enterprises.ts#hostAgritourism]] gates on season and daily headcount, requires an active non-crop policy above 20 heads, pays a standing-scaled gross and books labour in separate balanced postings. [[src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy]] records a solar/wind site on the field and as a structure (so NAV and forced-liquidation haircuts apply), stops crop development on that field via the `energyUse` seam, and records decommissioning liability; [[src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts]] pays contracted revenue at most once per year. [[src/farmbench/engine/diversified-enterprises.ts#buildDigester]] gates on herd size and [[src/farmbench/engine/diversified-enterprises.ts#applyDigestate]] returns nutrients through the soil path. Tools `offer_agritourism`, `convert_field_to_energy`, `settle_energy_contracts`, `build_digester`, `settle_biogas_revenue`, `apply_digestate` and `get_enterprise_status` expose the layer. Hunting leases and conservation/utility easements are now available as annual [[land-water#Reconsidered land enterprises]]; water-quality trading credits, exchange brokerage and multi-decade forestry remain out of scope.

## Final energy settlement guards

Metered export, digester coproducts and the byproduct gate now share the sale rules.

[[src/farmbench/tools/registry/diversification.ts#powerExportLienBlock]] gates both export tools on the lender lien release, so a pledged site or meter cannot post cash before the release. `get_enterprise_status` publishes the herd gate, flat-revenue flag, structure condition, settlement due day and digestate lots, and reports `creditStandalonePowerSurplus` explicitly as an advisory helper reachable only through metered export settlement. `settle_biogas_revenue` publishes flat cash and coproduct inventory value separately instead of netting them. [[src/farmbench/engine/diversified-enterprises.ts#fallbackClearSkySolarMj]] anchor-normalizes the solar fallback to the published Ames anchor, and digestate/seed lots are refused at every owned sale settlement path with a registered result code.
