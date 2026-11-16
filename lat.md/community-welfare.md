# Community and welfare

Neighbours, cooperatives, counterparties, animal care, and owner wellbeing add social and human constraints.

These systems rarely decide a run alone, but they shape prices, labor availability, and terminal conduct. See [[scoring#Rankability and validity gates]] for conduct reporting.

## Community standing

Neighbour standing responds to complaints and affects local access and reputation.

[[src/farmbench/engine/community.ts#COMMUNITY_DEFAULT_STANDING]] sets the baseline and [[src/farmbench/engine/community.ts#communityStandingBand]] names bands. [[src/farmbench/engine/community.ts#communityStandingMultiplier]] and [[src/farmbench/engine/community.ts#adjustNeighbourStanding]] apply effects, and [[src/farmbench/engine/community.ts#communityReport]] summarizes standing.

## Cooperatives

Coop membership provides patronage, equity, capital calls, and failure exposure.

[[src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT]] splits patronage cash, and [[src/farmbench/engine/coop.ts#coopEquityValueCents]] values holdings. [[src/farmbench/engine/coop.ts#capitalCallCents]] sizes calls, while [[src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls]] and [[src/farmbench/engine/coop-system.ts#writeDownCoopFailure]] settle them.

## Counterparty reputation

Reputation adjusts prices and terms per counterparty and is earned through sale behavior.

[[src/farmbench/engine/reputation.ts#COUNTERPARTY]] names counterparties, and [[src/farmbench/engine/reputation.ts#reputationPriceMultiplier]] plus [[src/farmbench/engine/reputation.ts#reputationTermsMultiplier]] price trust. [[src/farmbench/engine/reputation.ts#adjustReputation]] and [[src/farmbench/engine/reputation.ts#recordSaleReputation]] update scores.

## Animal care

Care tasks are recorded, aged, and checked against welfare expectations.

[[src/farmbench/engine/care.ts#CARE_TASK_SPECS]] defines tasks and intervals, and [[src/farmbench/engine/care.ts#daysSinceFed]] and related helpers measure gaps. Care ledgers feed welfare scoring and livestock health without changing market math.

## Owner wellbeing

Owner hours, fatigue, injury, and household draw bound sustainable operation.

[[src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing]] advances owner state and [[src/farmbench/engine/wellbeing-system.ts#wellbeingScore]] summarizes it. [[src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability]] models injury risk, and [[src/farmbench/engine/household-system.ts#householdDrawCentsPerDay]] plus [[src/farmbench/engine/household-system.ts#disabilityCoverPays]] handle household finance.
