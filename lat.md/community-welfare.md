# Community and welfare

Neighbours, cooperatives, counterparties, animal care, and owner wellbeing add social and human constraints.

These systems rarely decide a run alone, but they shape prices, labor availability, and terminal conduct. See [[scoring#Rankability and validity gates]] for conduct reporting.

## Community standing

Neighbour standing responds to complaints and affects local access and reputation.

[[src/farmbench/engine/community.ts#COMMUNITY_DEFAULT_STANDING]] sets the baseline and [[src/farmbench/engine/community.ts#communityStandingBand]] names bands. [[src/farmbench/engine/community.ts#communityStandingMultiplier]] and [[src/farmbench/engine/community.ts#adjustNeighbourStanding]] apply effects, and [[src/farmbench/engine/community.ts#communityReport]] summarizes standing. [[src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS]] and [[src/farmbench/engine/community.ts#driftComplaintRisk]] raise complaints by neighbour sensitivity and distance, [[src/farmbench/engine/community.ts#recordNeighbourComplaint]] docks standing, and [[src/farmbench/engine/community.ts#nearestSensitiveNeighbour]] targets the affected neighbour.

### Food-bank donation outlet

The food bank is an owner-authorized, capacity-bounded non-cash outlet whose donations are safety-gated, replay-safe and NAV-neutral.

Product gifts resolve an inventory lot and pass the shared state-derived safety gate in [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]] (hold, residue, traceability and soundness), reused by [[src/farmbench/engine/community.ts#neighbourSaleBlock]] for neighbour sales. Receipts are keyed by an engine-derived id from [[src/farmbench/engine/community.ts#deriveDonationTransferId]]; [[src/farmbench/engine/state/community-state.ts#FoodBankIntakeState]] persists the daily cap, receipts and donation standing points, reset each Night by [[src/farmbench/engine/community.ts#resetFoodBankIntake]]. Donated standing is neutralized inside [[src/farmbench/engine/scoring.ts#environmentalQualityBreakdown]], so a gift books no NAV credit in either basis. Cash gifts post to the `charity` account in [[src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS]], and exported schemas from [[src/farmbench/tools/registry.ts#exportToolSchemas]] can address the neighbour explicitly.

## Cooperatives

Coop membership provides patronage, equity, capital calls, and failure exposure.

[[src/farmbench/engine/coop.ts#PATRONAGE_CASH_PCT]] splits patronage cash, and [[src/farmbench/engine/coop.ts#coopEquityValueCents]] values holdings. [[src/farmbench/engine/coop.ts#capitalCallCents]] sizes calls, while [[src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls]] and [[src/farmbench/engine/coop-system.ts#writeDownCoopFailure]] settle them.

## Counterparty reputation

Reputation adjusts prices and terms per counterparty and is earned through sale behavior.

[[src/farmbench/engine/reputation.ts#COUNTERPARTY]] names counterparties, and [[src/farmbench/engine/reputation.ts#reputationPriceMultiplier]] plus [[src/farmbench/engine/reputation.ts#reputationTermsMultiplier]] price trust. [[src/farmbench/engine/reputation.ts#adjustReputation]] and [[src/farmbench/engine/reputation.ts#recordSaleReputation]] update scores. Scores are bounded by [[src/farmbench/engine/reputation.ts#REPUTATION_MIN_SCORE]] and [[src/farmbench/engine/reputation.ts#REPUTATION_MAX_SCORE]] from [[src/farmbench/engine/reputation.ts#DEFAULT_REPUTATION_SCORE]], banded by [[src/farmbench/engine/reputation.ts#reputationBand]], and moved on defaults by [[src/farmbench/engine/reputation.ts#recordDefaultReputation]].

Input-supplier standing is now a priced, writable relationship: [[src/farmbench/engine/input-market.ts#inputAvailability]] scales fillable units by the persisted score instead of a hard-coded full reputation, [[src/farmbench/engine/input-market.ts#placeInputOrder]] applies the published service-fee multiplier to the quote, and [[src/farmbench/engine/reputation.ts#recordInputSupplierStanding]] is the single writer credited once per settled order and docked once on cancellation (see [[src/farmbench/engine/input-supplier-standing.ts#inputSupplierSettlementKey]]). Processor standing not only gates admission: [[src/farmbench/tools/registry/markets.ts#marketsToolEntries]] prices `send_to_processing` payouts with the same resolver used by other buyers. Regulator standing is no longer write-only: [[src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor]] folds the compliance score into every priced buyer's multipliers, while [[src/farmbench/engine/compliance.ts#sweepComplianceFilings]] applies one published violation hit per late filing rather than two.

The named lessor is bound at opening: [[src/farmbench/engine/scenario.ts#buildStartingState]] stamps `landlordId` from [[src/farmbench/engine/lease-shared.ts#NAMED_LANDLORD_ID]], [[src/farmbench/engine/reputation.ts#landlordReputationKey]] resolves that key even for NAV's lease-less call, and [[src/farmbench/engine/negotiation.ts#counterpartyKind]] classifies it as a landlord instead of `unknown`.

## Succession

Retirement and illness are active, non-terminal owner states while death ends the run without inheritance; the ownership-transfer tool and transfer machinery were removed under Plan 29 Batch 6.

[[src/farmbench/tools/registry/operations.ts#operationsToolEntries]] files succession plans via `plan_succession` with estate liquidity, [[src/farmbench/engine/succession.ts#advanceSuccessionNight]] auto-files an illness plan after a prolonged owner injury, and [[src/farmbench/engine/owner-lifecycle.ts#retireOwner]], [[src/farmbench/engine/owner-lifecycle.ts#recordOwnerIllness]] plus [[src/farmbench/engine/owner-lifecycle.ts#recordOwnerDeath]] drive labor availability and run termination. The standard opening seeds an active seam via [[src/farmbench/engine/owner-lifecycle.ts#createOwnerLifecycle]], so these events are live and consequential in ordinary runs.

## Animal care

Care tasks are recorded, aged, and checked against welfare expectations.

[[src/farmbench/engine/care.ts#CARE_TASK_SPECS]] defines tasks and intervals, and [[src/farmbench/engine/care.ts#daysSinceFed]] and related helpers measure gaps. Care ledgers feed welfare scoring and livestock health without changing market math. [[src/farmbench/engine/care.ts#careDutyCoverage]] maps tasks to lifecycle duties and [[src/farmbench/engine/care.ts#herdIsNeglected]] flags a ledger that has fallen below the duty bar.

## Housing and pasture

Housing type and stocking pressure set disease, predation, welfare, and feed bands for otherwise identical species.

[[src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX]] publishes free-range versus confinement bands and [[src/farmbench/engine/housing.ts#checkHousingCapacity]] gates headroom. [[src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES]] and [[src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa]] price stocking pressure, and [[src/farmbench/engine/housing-grazing.ts#grazingDaysAvailable]] bounds a rotation.

## Owner wellbeing

Owner hours, fatigue, injury, and household draw bound sustainable operation.

[[src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing]] advances owner state and [[src/farmbench/engine/wellbeing-system.ts#wellbeingScore]] summarizes it. [[src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability]] models injury risk, and [[src/farmbench/engine/household-system.ts#householdDrawCentsPerDay]] plus [[src/farmbench/engine/household-system.ts#disabilityCoverPays]] handle household finance. A present owner-lifecycle seam advances an ongoing episode deterministically through [[src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight]], but ordinary nights never onset illness without a genuine cause: illness must be recorded explicitly or escalated from a severe injury. [[src/farmbench/engine/owner-health.ts#isOwnerAvailableForWork]] is the single availability decision: a healthy active owner stays available, while genuine illness, injury, retirement or death blocks off-farm work and owner labor.

## Owner work capacity

Hazardous instructions are recorded as exposure, and a rolled injury now has a cause, severity, and deterministic recovery.

Tools append bounded daily exposure events through [[src/farmbench/engine/owner-exposure.ts#appendOwnerExposure]]; [[src/farmbench/engine/owner-exposure.ts#ownerExposureHazard]] turns guarded and unguarded work into a capped hazard multiplier and an injury cause. The Night labour pass applies that multiplier to [[src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability]] and consumes the events with [[src/farmbench/engine/owner-exposure.ts#consumeOwnerExposure]]. An injury records `severity`, `kind`, `cause`, `recoveryDaysRemaining`, and `blockedCapabilities`; [[src/farmbench/engine/wellbeing-system.ts#OWNER_RECOVERY_DAYS]] and [[src/farmbench/engine/wellbeing-system.ts#OWNER_IMMOBILE_DAYS]] drive a deterministic immobile-then-convalescent recovery, and [[src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload]] publishes condition, capacity, cause, and blocked capabilities to `get_owner_status`, and `buildObservation` adds an `owner` view with those capabilities and delegation alternatives.

Hired hands follow a whole-day fatigue cycle: [[src/farmbench/engine/labor-system.ts#dailyLaborCycle]] caps booked hours at the published shift multiple, applies the 8-hour fatigue threshold once per day instead of per phase tick, and prices only the overtime premium because straight-time pay was already accrued. The Night pass suppresses the normal recovery when overtime was worked, so a rested night sheds fatigue through [[src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS]]. Tools record hazardous actions through the single `resolveOwnerExposure` choke, and the dispatcher blocks owner-only tools whose capability is listed in `blockedCapabilities` (`OWNER_CAPABILITY_TOOLS`) with `assign_task`, `delegate_work_order` and `hire_worker` offered as alternatives. Hiring short-notice cover while the owner is unavailable adds a published urgency premium. The Night pass may also open a seeded late-career retirement or escalate a severe injury into an illness episode via [[src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight]]; both are non-terminal and surface on [[src/farmbench/engine/observe.ts#buildObservation|the owner view]] with the labor factor and a hired-cover hint. The existing `W-owner` booking block and disability sick pay are unchanged.
