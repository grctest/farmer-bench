# Season workflows

A season plans seeds, seals attempt manifests, journals progress, and publishes reports.

Season is the benchmark's outer loop: shared seeds make models comparable, and manifests make results auditable. See [[scoring#Season orchestration]] for the execution loop and [[validity]] for gates.

## Planning

Common seed sets and replicates keep models on the same farms.

[[src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS]] fixes the horizon and [[src/farmbench/season/manager.ts#planSeasonAttempts]] expands seeds into attempts. [[src/farmbench/season/manager.ts#effectiveSeedFor]] derives replicate seeds, and [[src/farmbench/season/manager.ts#assertCommonSeasonSeedSet]] rejects mismatched sets.

## Manifests and sealing

Attempt manifests are content-hashed and sealed into one season bundle.

[[src/farmbench/season/manifests.ts#attemptContentHash]] hashes an attempt core and [[src/farmbench/season/manifests.ts#sealManifestContentHashes]] seals the set. [[src/farmbench/season/manifests.ts#createSeasonManifestBundle]] builds the bundle, and [[src/farmbench/season/manifests.ts#writeSeasonManifest]] plus [[src/farmbench/season/manifests.ts#readSeasonManifest]] persist it. [[src/farmbench/season/manager.ts#seasonArchiveContentHash]] binds archive content into the seal, and the attempt lifecycle runs through [[src/farmbench/season/manager.ts#startSeasonAttempt]], [[src/farmbench/season/manager.ts#completeSeasonAttempt]], and [[src/farmbench/season/manager.ts#archiveSeasonAttempt]]. The `get_season_manifest` read-only tool exposes a committed bundle by season id (default `cli-season`) and returns `NOT_FOUND` when none exists.

## Progress and resume

A durable journal lets interrupted seasons resume without rerunning finished attempts.

[[src/farmbench/season/progress.ts#appendSeasonProgress]] writes events, and [[src/farmbench/season/progress.ts#readSeasonProgress]] plus [[src/farmbench/season/progress.ts#readResumableManifests]] recover state. Terminal attempts are reused by run ID.

## Pilots and human baselines

Small pilots size variance, while human cohorts anchor difficulty.

[[src/farmbench/season/pilot.ts#PILOT_OFFICIAL_N]] fixes pilot size and [[src/farmbench/season/pilot.ts#evaluatePilot]] summarizes results. [[src/farmbench/season/human-baseline.ts#HUMAN_COHORTS]] lists cohorts, and [[src/farmbench/season/human-baseline.ts#runCurriculumAttempt]] runs the curriculum over [[src/farmbench/season/human-baseline.ts#CURRICULUM_SCENARIOS]]; [[src/farmbench/season/human-baseline.ts#buildHumanBaselineReport]] and [[src/farmbench/season/human-baseline.ts#writeHumanBaselineReport]] publish the comparison. `get_human_baselines` exposes non-scoring records and cohort definitions through [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]].

## Reports

Leaderboards and reports rank only rankable manifests and carry validity evidence.

[[src/farmbench/season/reports.ts#buildSeasonLeaderboard]] ranks models and [[src/farmbench/season/reports.ts#buildSeasonReport]] assembles totals. [[src/farmbench/season/reports.ts#collectSeasonEvidence]] gathers audit evidence, and [[src/farmbench/season/reports.ts#writeSeasonReport]] persists the result. [[src/farmbench/season/reports.ts#checkSeasonAttemptArchives]] verifies attempt archives and [[src/farmbench/season/reports.ts#manifestsToResultRecords]] converts manifests into result records.

## Cost and closure reporting

Per-model cost reporting and season-closure guards make published cost and seed evidence auditable.

[[src/farmbench/season/orchestration.ts#buildModelCostReports]] builds [[src/farmbench/season/orchestration.ts#ModelCostReport]] entries with per-provider token, latency, round, and estimated cost (the estimate stays null without an explicit per-token rate). At closure, [[src/farmbench/season/manager.ts#assertSeasonCloseable]] validates the attempt set, [[src/farmbench/season/manager.ts#sealSeasonArchives]] binds archive content hashes, and [[src/farmbench/season/manager.ts#commitSeasonSeedSet]] pins the effective seed set; [[src/farmbench/season/manager.ts#replaceHarnessFailedAttempt]] controls harness-failure replacement.

## Attempt execution module

Attempt loops, harness recovery, provenance, and archive sealing live in one module.

[[src/farmbench/season/attempt.ts#executeAttempt]] runs one declared attempt, and [[src/farmbench/season/attempt.ts#recordHarnessFailure]] seals a harness failure manifest. [[src/farmbench/season/attempt.ts#fallbackHarnessManifest]] provides a non-rankable recovery manifest, while [[src/farmbench/season/attempt.ts#seasonFailureClass]] owns the published failure mapping.
