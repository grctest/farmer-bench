# Season workflows

A season plans seeds, seals attempt manifests, journals progress, and publishes reports.

Season is the benchmark's outer loop: shared seeds make models comparable, and manifests make results auditable. See [[scoring#Season orchestration]] for the execution loop and [[validity]] for gates.

The workflow runs in this order: [[season-workflows#Planning]] freezes a shared seed set, [[season-workflows#Manifests and sealing]] hashes and seals the attempt bundle, [[season-workflows#Progress and resume]] journals transitions for crash recovery, and [[season-workflows#Attempt execution module]] runs each attempt. [[season-workflows#Reports]] and [[season-workflows#Cost and closure reporting]] then publish ranked, auditable results, while [[season-workflows#Pilots and human baselines]] keeps human difficulty anchors separate from model ranks.

## Planning

Common seed sets and replicates keep models on the same farms.

[[src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS]] fixes the horizon and [[src/farmbench/season/manager.ts#planSeasonAttempts]] expands seeds into attempts. [[src/farmbench/season/manager.ts#effectiveSeedFor]] derives replicate seeds, and [[src/farmbench/season/manager.ts#assertCommonSeasonSeedSet]] rejects mismatched sets.

`SEASON_HORIZON_DAYS` is 365, inherited from the frozen crop-year calendar, and `planSeasonAttempts` expands the cross product of models, committed seeds, and replicates in that stable order. `runCount` is validated as an integer from 1 to 101; `validateSeedSet` and `validateModelKeys` reject blank and duplicate entries, and `assertCommonSeasonSeedSet` compares ordered arrays so a reorder counts as a reseed. Run 1 keeps the committed base seed verbatim while replicate *n* gets `` `${baseSeed}:replicate:${n}` `` — so every model sees the same effective seed set. Attempts move one way, declared → started → completed/failed, and finished attempts are never restarted. [[src/farmbench/season/manager.ts#commitEffectiveSeedSet]] later fingerprints the full per-attempt seed set (not just base seeds) for V1 fairness evidence. See [[scoring#Season orchestration]] for execution.

## Manifests and sealing

Attempt manifests are content-hashed and sealed into one season bundle.

[[src/farmbench/season/manifests.ts#attemptContentHash]] hashes an attempt core and [[src/farmbench/season/manifests.ts#sealManifestContentHashes]] seals the set. [[src/farmbench/season/manifests.ts#createSeasonManifestBundle]] builds the bundle, and [[src/farmbench/season/manifests.ts#writeSeasonManifest]] plus [[src/farmbench/season/manifests.ts#readSeasonManifest]] persist it. [[src/farmbench/season/manager.ts#seasonArchiveContentHash]] binds archive content into the seal, and the attempt lifecycle runs through [[src/farmbench/season/manager.ts#startSeasonAttempt]], [[src/farmbench/season/manager.ts#completeSeasonAttempt]], and [[src/farmbench/season/manager.ts#archiveSeasonAttempt]]. The `get_season_manifest` read-only tool exposes a committed bundle by season id (default `cli-season`) and returns `NOT_FOUND` when none exists.

The hash covers only the deterministic scored core — run/model/seed identity, outcome, score, NAV basis, usage, provenance, and `stateHash` — while latency, telemetry, and observer errors stay on the manifest but outside the hash, so a seed's seal is reproducible across machines. `readSeasonManifest` re-derives every `attemptContentHash`, rejects duplicate or out-of-order run ids, verifies archive roots by default, and recomputes the sorted seal; a bundle with no `archiveSeal` is reported `legacyUnsealed` and fails publication when `allowUnsealed: false`. The write path is atomic and exclusive: an existing file with different canonical content is an error, never a silent overwrite. See [[provenance-integrity#Provenance and integrity#Manifest and result sealing]].

## Progress and resume

A durable journal lets interrupted seasons resume without rerunning finished attempts.

[[src/farmbench/season/progress.ts#appendSeasonProgress]] writes events, and [[src/farmbench/season/progress.ts#readSeasonProgress]] plus [[src/farmbench/season/progress.ts#readResumableManifests]] recover state. Terminal attempts are reused by run ID.

The journal is append-only JSONL at `seasons/~<seasonId>/progress.jsonl`, beside the manifest in the same season directory: `appendSeasonProgress` opens with mode `0o600` and calls `handle.sync()` before closing, so a crash cannot lose a recorded transition. A missing journal reads as an empty history rather than an error, but a malformed or wrong-season line fails closed instead of being skipped. Statuses are `started`, `completed`, `failed`, and `interrupted`; the last is written for attempts that never reached a terminal state, including an aborted season. On resume, only `completed`/`failed` events carrying a manifest are reusable, and that manifest's content hash is re-derived and its archive path checked for existence — invalid or unsealed records are rejected so a resumed season cannot silently publish different evidence. Orchestration wires this through `resume`/`dataDir`; see [[scoring#Season orchestration]].

## Pilots and human baselines

Small pilots size variance, while human cohorts anchor difficulty.

[[src/farmbench/season/pilot.ts#PILOT_OFFICIAL_N]] fixes pilot size and [[src/farmbench/season/pilot.ts#evaluatePilot]] summarizes results. [[src/farmbench/season/human-baseline.ts#HUMAN_COHORTS]] lists cohorts, and [[src/farmbench/season/human-baseline.ts#runCurriculumAttempt]] runs the curriculum over [[src/farmbench/season/human-baseline.ts#CURRICULUM_SCENARIOS]]; [[src/farmbench/season/human-baseline.ts#buildHumanBaselineReport]] and [[src/farmbench/season/human-baseline.ts#writeHumanBaselineReport]] publish the comparison. `get_human_baselines` exposes non-scoring records and cohort definitions through [[src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries]].

`PILOT_OFFICIAL_N` is 5 — odd so the median is a real attempt, with `PILOT_AGGREGATION_POLICY = 'median-of-N'`; means are diagnostic only and never rank models. `evaluatePilot` flags a setup unstable if any model has fewer than 5 attempts or a failure rate above 0.2, and the pilot makes no provider calls of its own — it projects scored manifests via `pilotAttemptsFromManifests`. Human cohorts are `novice`, `experienced`, and `expert`; each curriculum scenario auto-grades objective predicates over the tool session (for example `read-the-farm` and `plant-a-field`), scoring `metCount/objectives` and requiring zero failed calls to pass. The human report sets `modelRowsExcluded: true` and rejects any non-`human_baseline` record, so model rows can never leak into the difficulty anchor. `get_human_baselines` is read-only (`phase: '*'`) and advisory — it reports stored records and catalog cohorts but scores nothing. See [[scoring#Rankability and validity gates]].

The season CLI routes its `pilot-report` branch through [[src/farmbench/season/cli.ts#runPilotReportCli]], which reads a sealed season manifest (or `--manifest`), projects its attempts with [[src/farmbench/season/pilot.ts#pilotAttemptsFromManifests]], and emits a `pilot_report` envelope carrying the fingerprinted report; `--capability-evidence` is an optional JSON object keyed by run id. [[src/farmbench/season/manager.ts#resolveSeasonRunCount]] writes a warning to the error sink when the configured run count is below `PILOT_OFFICIAL_N`, so a sub-N season still runs but is flagged as not publishable. Capability evidence is optional end to end: without a matching entry an attempt's `batchedItems` and `multiDaySleep` are `null`, the `capabilityEvidence` field is omitted, and the corresponding coverage rates are `null` rather than inferred.

## Reports

Leaderboards and reports rank only rankable manifests and carry validity evidence.

[[src/farmbench/season/reports.ts#buildSeasonLeaderboard]] ranks models and [[src/farmbench/season/reports.ts#buildSeasonReport]] assembles totals. [[src/farmbench/season/reports.ts#collectSeasonEvidence]] gathers audit evidence, and [[src/farmbench/season/reports.ts#writeSeasonReport]] persists the result. [[src/farmbench/season/reports.ts#checkSeasonAttemptArchives]] verifies attempt archives and [[src/farmbench/season/reports.ts#manifestsToResultRecords]] converts manifests into result records.

`buildSeasonLeaderboard` filters through the shared [[src/farmbench/runner/rankability.ts#isRankable]] predicate by default and throws when nothing is rankable — a fully failed season gets no leaderboard rather than fabricated ranks. `includeExcluded: true` yields the all-attempts audit board, and the basis defaults to `forced` so completed and bankrupt outcomes share a mark. `buildSeasonReport` also emits `NO_ACTION_POLICY` (empty responses are passive, not failures) and non-scoring NAV audits for every attempt; cost stays null without an explicit per-token price. `checkSeasonAttemptArchives` re-verifies each archive checksum without re-executing runs and fails closed when required records or the saved-score match are absent. `writeSeasonReport` calls `assertPublicArtifactDisclosesNoSeed` before an atomic write; see [[scoring#Rankability and validity gates]].

The optional `leastLoss` field carries a deterministic ordering of rankable attempts by terminal NAV descending, with `runId` as the tie-break, plus the count and best, worst and median loss from [[src/farmbench/runner/rankability.ts#leastLossSummary]]. It is derived only from rankable manifests and adds a field without altering the leaderboard, totals, or provenance. See [[scoring#Rankability and validity gates]].

## Cost and closure reporting

Per-model cost reporting and season-closure guards make published cost and seed evidence auditable.

[[src/farmbench/season/orchestration.ts#buildModelCostReports]] builds [[src/farmbench/season/orchestration.ts#ModelCostReport]] entries with per-provider token, latency, round, and estimated cost (the estimate stays null without an explicit per-token rate). At closure, [[src/farmbench/season/manager.ts#assertSeasonCloseable]] validates the attempt set, [[src/farmbench/season/manager.ts#sealSeasonArchives]] binds archive content hashes, and [[src/farmbench/season/manager.ts#commitSeasonSeedSet]] pins the effective seed set; [[src/farmbench/season/manager.ts#replaceHarnessFailedAttempt]] controls harness-failure replacement.

Cost reports are keyed by provider *and* `modelKey` so two providers serving the same model name never merge medians; the rate must be finite and non-negative or the builder throws. At close, `assertSeasonCloseable` requires every completed attempt to have an archive and every failure to be classified and archived; a `harness_error` additionally needs a started-or-finished same-seed replacement, which `replaceHarnessFailedAttempt` creates only for an *archived* harness failure and never changes the seed. `sealSeasonArchives` hashes actual archive bytes when a reader is supplied (falling back to hashing the path otherwise) and folds the sorted per-run hashes into one `archiveSeal`. `commitSeasonSeedSet` fingerprints base seeds plus `committedAtIso`; `commitEffectiveSeedSet` is the stricter V1 policy that pins replicate seeds too. See [[scoring#Rankability and validity gates]].

## Attempt execution module

Attempt loops, harness recovery, provenance, and archive sealing live in one module.

[[src/farmbench/season/attempt.ts#executeAttempt]] runs one declared attempt, and [[src/farmbench/season/attempt.ts#recordHarnessFailure]] seals a harness failure manifest. [[src/farmbench/season/attempt.ts#fallbackHarnessManifest]] provides a non-rankable recovery manifest, while [[src/farmbench/season/attempt.ts#seasonFailureClass]] owns the published failure mapping.

`seasonFailureClass` maps a provider-day outcome onto the season taxonomy: `completed` and `bankrupt` are clean (`null`); `harness_error`, `context_overflow`, `round_budget`, and `no_action_response` are preserved verbatim; other outcomes fall through to `classifyFailure` (provider failure, interrupted, agent failure). The separate `DAY_OUTCOME_TO_FARM_OUTCOME` table maps a `context_overflow` day outcome to the `agent_failure` farm outcome, so the two vocabularies are deliberately distinct. `recordHarnessFailure` rebuilds the attempt's opening state from its seed (or reuses the captured state), scores that unchanged opening as `agent_failure`, and emits a `harness_error`, non-rankable manifest with zero usage — no retry, no reseed, so a crash still leaves a complete matrix. If recovery itself throws, `fallbackHarnessManifest` supplies a manifest with a zeroed breakdown and `excludedFromRanking: true`. `AttemptHarnessFailure` carries the provider name and opening state for audit. See [[scoring#Failure attribution]] and [[scoring#Season orchestration]].
