# Scoring and benchmark

Benchmark comparison rests on dual-basis NAV scoring, ranked outcomes, season orchestration, and publication gates.

Scores always carry both holding and forced-liquidation bases so snapshots, drivers, and leaderboards cannot silently disagree. See [[persistence#Manifests and archives]] for how scores are sealed.

## NAV and outcomes

NAV is the single source of truth for farm value, with bankruptcy forcing the liquidation basis.

[[src/farmbench/engine/scoring.ts#scoreFarmRun]] scores opening against terminal on the policy-selected basis and always returns both bases. [[src/farmbench/engine/scoring.ts#computeNav]] reports the holding mark while [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]] applies [[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]]. [[src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH]] versions the policy, [[src/farmbench/engine/scoring.ts#FarmOutcome]] enumerates terminal states, and [[src/farmbench/engine/scoring.ts#isBankrupt]] gates bankrupt-state behavior across snapshots and the dispatcher.

## Season orchestration

A season runs every declared seed-by-model attempt once with bounded parallelism and sealed provenance.

[[src/farmbench/season/orchestration.ts#orchestrateSeason]] sorts attempts into stable order, prefetches providers, enforces per-provider concurrency, and records [[src/farmbench/season/orchestration.ts#AttemptManifest]] results with content hashes. Each attempt executes provider days via [[src/farmbench/providers/session.ts#runProviderDay]], which loops morning to night with per-phase prompts, retries, and explicit failure outcomes. Medians aggregate by provider and model key.

## Rankability and validity gates

Only clean completed and bankrupt outcomes rank; everything else is auditable but excluded.

[[src/farmbench/runner/rankability.ts#isRankable]] is the canonical predicate shared by cards, manifests, and gates, with [[src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS]] guarding small-sample publication. The V1–V9 publication gates in [[src/farmbench/validity/gates.ts#ValidityGateId]] check horizon, fairness evidence, outcome handling, and basis consistency before any leaderboard counts.

## Failure attribution

Terminal failures keep their own class so context limits are not mistaken for harness bugs.

[[src/farmbench/season/orchestration.ts#seasonFailureClass]] preserves `context_overflow` as a distinct failure class while still excluding it from ranking. Attempt manifests also carry bounded harness faults and non-fatal telemetry warnings for diagnosis.
