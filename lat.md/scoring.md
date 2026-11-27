# Scoring and benchmark

Benchmark comparison rests on dual-basis NAV scoring, ranked outcomes, season orchestration, and publication gates.

Scores always carry both holding and forced-liquidation bases so snapshots, drivers, and leaderboards cannot silently disagree. See [[persistence#Manifests and archives]] for how scores are sealed.

## NAV and outcomes

NAV is the single source of truth for farm value, with bankruptcy forcing the liquidation basis.

[[src/farmbench/engine/scoring.ts#scoreFarmRun]] scores opening against terminal on the policy-selected basis and always returns both bases. [[src/farmbench/engine/scoring.ts#computeNav]] reports the holding mark while [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]] applies [[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]]. [[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]] versions the policy, [[src/farmbench/engine/scoring.ts#FarmOutcome]] enumerates terminal states, and [[src/farmbench/engine/scoring.ts#isBankrupt]] gates bankrupt-state behavior across snapshots and the dispatcher. [[src/farmbench/engine/scoring.ts#computeDetailedNav]] breaks the mark into [[src/farmbench/engine/scoring.ts#navAssetTotalCents]] and [[src/farmbench/engine/scoring.ts#navLiabilityTotalCents]], and [[src/farmbench/engine/scoring.ts#reconcileNavBreakdown]] with [[src/farmbench/engine/scoring.ts#assertNavBreakdownReconciles]] keeps the parts summing to the whole. [[src/farmbench/engine/scoring.ts#deferredSaleClawbackCents]] discounts deferred receivables and [[src/farmbench/engine/scoring.ts#terminalSettlementPayout]] settles the final basis. Land-enterprise enrollment now credits its annual payment once through cash: the former duplicate receivable was removed from the raw sums behind [[src/farmbench/engine/scoring.ts#computeDetailedNav]], so NAV with enrollments is lower and prior baselines are not directly comparable. Scoring is intentionally lien-agnostic (LC-16): pledged assets carry the same value in both bases, and a clean covenant record earns no score bonus; liens change recovery priority through [[src/farmbench/engine/fsa.ts#insolvencyRecovery]] in [[src/farmbench/engine/scoring.ts#terminalSettlementPayout]].

### Single-authority valuation adjustments

Terminal herd value and structure write-downs are each owned by one authority so NAV moves once per change.

Terminal herd value follows [[src/farmbench/engine/zone-observability.ts#livestockNavValueCents]], which rescales the opening baseline by surviving head, health and condition; the signed delta lands in the herd bucket of [[src/farmbench/engine/scoring.ts#environmentalQualityBreakdown]] so head loss moves NAV once. Structure write-downs are owned by [[src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage]]: scoring prices the published `fullResaleValueCents` basis and applies one condition write-down, so the net equals the recorded resale value. [[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]] is the sole growing-crop haircut authority; [[src/farmbench/engine/crop-valuation.ts#growingCropValueCents]] reports the unhaircut mark.

### Optional NAV buckets and settlement posting

Optional NAV buckets are signed, neutral when their seam is absent, and priced by the shared NAV and posting seams.

[[src/farmbench/engine/scoring.ts#environmentalQualityBreakdown]] also prices neighbour standing, soil N/P/K with compaction and stone, structure condition, honey grade, herd condition, power continuity and traceability credit; every new bucket is signed and neutral when its state is absent. Power continuity reads `extendedSystems.power.availabilityFactor` and traceability reads `extendedSystems.verification.traceabilityCreditCents`; both are defined but have no producer yet and stay neutral until one is wired. Registered infrastructure assets are priced by [[src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents]] from the published registration cost, persisted condition and a single failure/repair write-down; the signed bucket participates in both NAV bases and stays neutral when the seam is absent. Registered manure-storage facilities are priced by [[src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents]] inside the structures bucket from the published registration cost and condition, and the MMP filing fee stays in [[src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents]] inside obligations only while `recordsRetainedThroughYearIndex` has not passed; both named audit buckets are zero when their seams are absent. [[src/farmbench/season/attempt.ts#terminalSettlementPosting]] calls [[src/farmbench/engine/scoring.ts#terminalSettlementPayout]] only on the forced-liquidation basis, returning balanced ledger entries and the resulting cash; holding attempts post nothing, leaving golden manifests unchanged.

#### Audit bucket serialization

The two audit buckets are enumerable, optional NAV fields with slots in [[src/farmbench/runner/results.ts]], so score cards survive validation and persistence. They stay outside all NAV sums, so values already inside structures and obligations are never counted twice.

## Season orchestration

A season runs every declared seed-by-model attempt once with bounded parallelism and sealed provenance.

[[src/farmbench/season/orchestration.ts#orchestrateSeason]] sorts attempts into stable order, prefetches providers, enforces per-provider concurrency, and records [[src/farmbench/season/orchestration.ts#AttemptManifest]] results with content hashes. Each attempt executes provider days via [[src/farmbench/providers/session.ts#runProviderDay]], which loops morning to night with per-phase prompts, retries, and explicit failure outcomes. Medians aggregate by provider and model key.

## Rankability and validity gates

Only clean completed and bankrupt outcomes rank; everything else is auditable but excluded.

[[src/farmbench/runner/rankability.ts#isRankable]] is the canonical predicate shared by cards, manifests, and gates, with [[src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS]] guarding small-sample publication. [[src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES]] lists the eligible outcomes, while [[src/farmbench/runner/rankability.ts#shouldExcludeFromRanking]] and [[src/farmbench/runner/rankability.ts#requiresSameSeedReplacement]] apply exclusions. The V1–V9 publication gates in [[src/farmbench/validity/gates.ts#ValidityGateId]] check horizon, fairness evidence, outcome handling, and basis consistency before any leaderboard counts.

## Failure attribution

Terminal failures keep their own class so context limits are not mistaken for harness bugs.

[[src/farmbench/season/attempt.ts#seasonFailureClass]] preserves `context_overflow` as a distinct failure class while still excluding it from ranking. Attempt manifests also carry bounded harness faults and non-fatal telemetry warnings for diagnosis.
