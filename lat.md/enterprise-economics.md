# Enterprise economics

Ancillary income, honey grading, insurance, lending, chains, options, varieties, and soil grading price the farm's edge cases.

These modules add revenue and risk beyond core crops and livestock. See [[finance]] for the ledger and [[marketing-channels]] for sale paths.

## Ancillary income

Off-farm work and ancillary enterprises add capped income with owner-hour conflicts.

[[src/farmbench/engine/ancillary-income.ts#ancillaryIncomeCents]] computes income and [[src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents]] caps it per phase. [[src/farmbench/engine/ancillary-income.ts#offFarmWageCents]] prices off-farm work, and [[src/farmbench/engine/ancillary-income.ts#ownerHourConflict]] competes with farm chores.

## Apiary quality

Honey grading, extraction labor, forage quality, and buyer channels price pollination side income.

[[src/farmbench/engine/apiary-quality.ts#honeyGrade]] grades honey and [[src/farmbench/engine/apiary-quality.ts#extractionLabour]] prices extraction. [[src/farmbench/engine/apiary-quality.ts#forageIndex]] and [[src/farmbench/engine/apiary-quality.ts#buyerChannelGate]] gate sale, with [[src/farmbench/engine/apiary-quality.ts#HONEY_EXTRACTION_KG_PER_WORKER_DAY]] setting throughput.

## Upkeep, insurance, and lending

Deferred upkeep accrual, insurance premia, and lender covenants price slow-moving obligations.

[[src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual]] accrues neglected upkeep. [[src/farmbench/engine/insurance.ts#insurancePremium]] prices cover, and [[src/farmbench/engine/lender.ts#ADVANCE_RATE_PCT]] plus the operating-line due day define lender terms.

## Chains and sale paths

Lifecycle chains and grade-adjusted sale paths connect production to buyers.

[[src/farmbench/engine/lifecycle-chains.ts#chainSeasonStage]] stages chain obligations and [[src/farmbench/engine/lifecycle-chains.ts#lifecycleChainNotices]] issues notices. [[src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents]] adjusts price for grade.

## Options and negotiation

Options add premium-based hedging, and negotiation sessions model bilateral bargaining.

[[src/farmbench/engine/options.ts#optionPremiumCentsPerUnit]] prices options and [[src/farmbench/engine/options.ts#optionMarginCents]] tracks margin. [[src/farmbench/engine/negotiation.ts#createNegotiationSession]] opens bargaining, with [[src/farmbench/engine/negotiation.ts#submitNegotiationOffer]] and [[src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents]] resolving price.

## Varieties and soil grading

Seed varieties and soil classes change yield potential and risk.

[[src/farmbench/engine/varieties.ts#rankVarieties]] ranks choices and [[src/farmbench/engine/varieties.ts#varietiesForCrop]] lists options. [[src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier]] scales yield by class, and [[src/farmbench/engine/soil-grading.ts#compactionUplift]] prices compaction.
