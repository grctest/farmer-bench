# Validity

Publication validity is proven from explicit evidence: V1–V9 gates, calibrated ranges, exploit probes, and nightly harnesses.

Validity decides whether a scored run may join a leaderboard, and documents why. It is evidence-driven, never heuristic. See [[scoring#Rankability and validity gates]] for the rankability inputs these gates consume.

## Publication gates

Nine gates cover horizon, fairness, outcomes, archives, golden coverage, reference policy, exploits, dominance, calibration, and security.

[[src/farmbench/validity/gates.ts#ValidityGateId]] names V1–V9, and [[src/farmbench/validity/gates.ts#evaluateValidityGates]] evaluates them from [[src/farmbench/validity/gates.ts#ValidityEvidence]]. [[src/farmbench/validity/gates.ts#validityReleaseReport]] turns results into a publish/no-publish decision with evidence text.

## Nightly harness

A seeded nightly harness runs randomized examples and driver samples to catch regressions.

[[src/farmbench/validity/nightly-harness.ts#runNightlyHarness]] generates seeds with [[src/farmbench/validity/nightly-harness.ts#generateHarnessSeeds]] and runs [[src/farmbench/validity/nightly-harness.ts#NIGHTLY_EXAMPLE_COUNT]] examples. [[src/farmbench/validity/nightly-harness.ts#buildNightlyArtifact]] emits a reviewable artifact instead of a pass/fail bit.

## Calibration and performance

Calibration keeps modeled economics inside guardrails; performance suites keep hot paths budgeted.

[[src/farmbench/validity/calibration.ts#runCalibrationSweep]] checks modeled revenue against [[src/farmbench/validity/calibration.ts#REVENUE_GUARDRAIL]], and [[src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS]] sets budgets for tick, observation, dispatch, and related hot paths. [[src/farmbench/validity/performance.ts#measureProfile]] samples percentiles and [[src/farmbench/validity/performance.ts#comparePerformanceProfile]] compares against the committed baseline.

## Exploits, metamorphic, and counterfactual

Adversarial probes prove simple strategies cannot beat the scoring policy.

[[src/farmbench/validity/exploits.ts#runExploitBotSuite]] runs [[src/farmbench/validity/exploits.ts#EXPLOIT_BOT_IDS]] such as round-trip and spread bots. [[src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS]] asserts invariants across transformations, and [[src/farmbench/validity/counterfactual.ts#compareArchivedOutcomes]] compares replayed outcomes without rewriting archives.

## Performance profile evidence

Profiles now isolate persistence samples and include distribution and machine metadata.

[[src/farmbench/validity/performance.ts#runPerformanceProfile]] commits each persistence sample against a fresh store, reports min/stdev and peak heap on [[src/farmbench/validity/performance.ts#PerformanceSample]], and records CPU model and load average on [[src/farmbench/validity/performance.ts#PerformanceProfile]]. The grid case checks [[src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync]] against [[src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline]] for parity.

## Independent verifiers

Gates accept optional verifiers so published evidence is recomputed, not trusted.

[[src/farmbench/validity/gates.ts#ValidityVerifiers]] supplies an independent seed-commitment recomputation and archive verifier. [[src/farmbench/validity/gates.ts#evaluateValidityGates]] compares recomputed roots and commitments; a missing verifier result fails closed.
