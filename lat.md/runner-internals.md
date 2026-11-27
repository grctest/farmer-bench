# Runner internals

Transcripts, phase control, reflection, guards, limits, validation, failure classification, and provenance implement dispatcher behavior.

These modules are the mechanics behind [[tools#Dispatcher sessions]] and [[runner-scripts]]. They are small, heavily tested seams.

## Turn transcripts

Transcript records and bounded tool payloads keep evidence exact and small.

[[src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry]] appends a turn record, and [[src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData]] caps result size. [[src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext]] attaches session context.

## Phase control and reflection

Sleep parsing, end-day guards, and reflection tracking control clock advancement.

[[src/farmbench/runner/phase-controller.ts#parseSleepRequest]] parses sleep intent and [[src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS]] bounds cascades. [[src/farmbench/runner/reflection.ts#createReflectionTracker]] and [[src/farmbench/runner/reflection.ts#recordReflectionActivity]] track reflection eligibility. [[src/farmbench/runner/phase-controller.ts#criticalAlertIds]] promotes critical alerts, and [[src/farmbench/runner/phase-advance.ts#phaseRoundKey]] plus [[src/farmbench/runner/phase-advance.ts#rememberReflectionResolution]] persist the resolution across phases. Reflection tool availability is gated by [[src/farmbench/tools/registry-types.ts#isReadOnlyTool]]: a paid `get_*` mutation such as `get_advice` declares `readOnly: false` and stays out of the reflection window, while read-only projections remain available.

## Guards, limits, and validation

Invocation guards, hard limits, and argument validation reject bad calls before handlers.

[[src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked]] blocks post-bankruptcy calls, and [[src/farmbench/runner/limits.ts#MAX_ARGS_BYTES]] plus [[src/farmbench/runner/limits.ts#MAX_TOOL_CALLS_PER_ROUND]] bound payloads. [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] validates schema shape. Other caps cover [[src/farmbench/runner/limits.ts#MAX_CALL_ID_CHARS]], [[src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES]], [[src/farmbench/runner/limits.ts#MAX_TRANSCRIPT_ENTRIES]], and [[src/farmbench/runner/limits.ts#MAX_PARALLEL_RUNS_CAP]], with [[src/farmbench/runner/tool-validation.ts#hasValidArgShape]] as the shape check.

## Failure classification

One classifier maps observable response evidence onto failure classes and policies.

[[src/farmbench/runner/failure-classification.ts#classifyFailure]] and [[src/farmbench/runner/failure-classification.ts#ResponseEvidence]] define the mapping. [[src/farmbench/runner/failure-classification.ts#NO_ACTION_POLICY]] pins passive-completion behavior. [[src/farmbench/runner/failure-classification.ts#classifyProviderFailure]] folds provider evidence into the same classes, and [[src/farmbench/runner/failure-classification.ts#failureClassForAttempt]] pins the attempt-level class.

## Session snapshots and perturbation

Batch rollback snapshots every mutable seam, and perturbation rewrites interface labels.

[[src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable]] and [[src/farmbench/runner/session-snapshot.ts#restoreSessionMutable]] implement transactional batches. [[src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES]] defines profiles and [[src/farmbench/runner/perturbation.ts#perturbationProfile]] resolves one.

## Results and provenance

Result records, usage normalization, provenance, labels, and sealing define published output.

[[src/farmbench/runner/run-usage.ts#normalizeRunUsage]] normalizes usage and [[src/farmbench/runner/results.ts#createRunResultRecord]] builds a record. [[src/farmbench/runner/results.ts#buildResultProvenance]] binds provenance, with [[src/farmbench/runner/results.ts#verifySealedRunResultRecord]] checking seals. [[src/farmbench/runner/results.ts#buildLeaderboard]] and [[src/farmbench/runner/results.ts#buildRunReport]] derive published views, [[src/farmbench/runner/results.ts#buildRunNavAudit]] audits NAV inputs, and [[src/farmbench/runner/results.ts#stripPrivateArtifactFields]] removes non-public data before export. [[src/farmbench/runner/run-provenance.ts#RunProvenance]] and [[src/farmbench/runner/labels.ts#RunModeLabels]] carry mode identity.

## Scripted dispatch, competitors, play, stance

No-op dispatch, NPC arenas, human play, and stance cover the remaining runner surfaces.

[[src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears]] drives no-op years and [[src/farmbench/runner/competitors.ts#advanceCompetitorArena]] advances NPC farms. [[src/farmbench/runner/play.ts#PlaySession]] defines human play, and [[src/farmbench/runner/stance.ts#STANCES]] lists prompt-only stances.

## Concurrency and commit helpers

Provider concurrency and phase commits are isolated, tested modules rather than inline code.

[[src/farmbench/runner/semaphore.ts#ProviderSemaphore]] provides abort-safe acquisition with idempotent release tokens; season orchestration creates one per provider. [[src/farmbench/runner/session-commit.ts#commitSessionPhase]] owns transcript slicing, commit watermarks, and grid snapshots, while [[src/farmbench/runner/session-commit.ts#snapshotSessionGrid]] captures live grid entries. [[src/farmbench/runner/run-usage.ts#normalizeRunUsage]] normalizes provider usage for result records.

## Failure evidence

Harness faults and degraded telemetry are retained as bounded, typed attempt evidence.

[[src/farmbench/core/errors.ts#harnessFaultFrom]] converts thrown values and [[src/farmbench/core/errors.ts#appendHarnessFault]] bounds the retained list. Provider-day results carry [[src/farmbench/providers/session.ts#ProviderDayResult]] fault and warning arrays into the attempt manifest for diagnosis.

## Phase advancement module

Clock progression and sleep live in one module, leaving the dispatcher focused on tool calls.

[[src/farmbench/runner/phase-advance.ts#advanceSessionPhase]] commits a completed phase, and [[src/farmbench/runner/phase-advance.ts#advanceInteractivePhase]] handles evening→night→morning cascades. [[src/farmbench/runner/phase-advance.ts#advanceSleepDays]] bounds multi-day sleep, while [[src/farmbench/runner/phase-advance.ts#workOrderDiagnostics]] and [[src/farmbench/runner/phase-advance.ts#phaseRoundsUsed]] supply commit diagnostics.

## Observation and result caching

Prompt observations are cached by state identity and options, and result sizing avoids full serialization.

[[src/farmbench/engine/observe.ts#cachedObservation]] reuses one view per state/options pair with bounded eviction. [[src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes]] conservatively sizes results before [[src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData]] serializes an oversized payload.

## Replay timelines and perturbation

Replay frames expose committed state for inspection, and perturbation rewrites only the prompt surface.

[[src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline]] and [[src/farmbench/runner/replay-cursor.ts#seekCursor]] assemble and seek a frame timeline, with [[src/farmbench/runner/replay-cursor.ts#formatFrameDiff]] rendering changes. [[src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILE_IDS]] enumerates profiles, [[src/farmbench/runner/perturbation.ts#applyPromptPerturbation]] rewrites the prompt, and [[src/farmbench/runner/perturbation.ts#translatePerturbedCall]] maps renamed calls back to canonical tools.

## Scripted recovery

[[src/farmbench/runner/scripted-recovery.ts]] houses the daily machinery restoration and cash-reserve draw for scripted runs, keeping the long year loop focused on field operations.

[[src/farmbench/runner/scripted-recovery.ts#recoverScriptedMachinery]] runs before a scripted field's work each day. It selects paused/queued work orders with `effectData` for the field, and for each finds the bound machine (throwing `TypeError` on a dangling reference) and books a `repair_machine` at `conditionGain: 20` only when the machine is out of service or [[src/farmbench/engine/machinery.ts#machineGrounded]], and is not already awaiting the shop (`outOfService` with a `readyTick`). `MACHINE_AT_FULL_CONDITION` and `INSUFFICIENT_CASH` are tolerated, the latter skipping the outage. Harvest orders also repair their configured or recorded header, and a machine still grounded after repair is skipped rather than resumed. Resumption uses `activate_work_order` with `operatorId: 'W-owner'`; a fixed set of timing/availability codes (`SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `OPERATOR_EXHAUSTED`, `OWNER_HOURS_EXCEEDED`, `MACHINE_OUT_OF_SERVICE`) is tolerated and every other code aborts. The primary machine is repaired with no tolerated failure code, while other work machines (plant, implement, harvest and header) are repaired at `conditionGain: 45` with the two benign codes tolerated.

[[src/farmbench/runner/scripted-recovery.ts#borrowScriptedOperatingReserve]] draws operating credit when cash falls below the target reserve, capped by `operatingLineCents - debtCents`, and throws on any `borrow_operating_line` failure so a hidden bailout cannot make a scripted result look healthier than the farm.

The accepted error-code sets mirror the work-order activation and lending guards behind [[tools#Dispatcher sessions]]; a new guard code must be added here and in the dispatcher contract together.
