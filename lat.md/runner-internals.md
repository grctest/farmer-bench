# Runner internals

Transcripts, phase control, reflection, guards, limits, validation, failure classification, and provenance implement dispatcher behavior.

These modules are the mechanics behind [[tools#Dispatcher sessions]] and [[runner-scripts]]. They are small, heavily tested seams.

## Turn transcripts

Transcript records and bounded tool payloads keep evidence exact and small.

[[src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry]] appends a turn record, and [[src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData]] caps result size. [[src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext]] attaches session context.

## Phase control and reflection

Sleep parsing, end-day guards, and reflection tracking control clock advancement.

[[src/farmbench/runner/phase-controller.ts#parseSleepRequest]] parses sleep intent and [[src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS]] bounds cascades. [[src/farmbench/runner/reflection.ts#createReflectionTracker]] and [[src/farmbench/runner/reflection.ts#recordReflectionActivity]] track reflection eligibility.

## Guards, limits, and validation

Invocation guards, hard limits, and argument validation reject bad calls before handlers.

[[src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked]] blocks post-bankruptcy calls, and [[src/farmbench/runner/limits.ts#MAX_ARGS_BYTES]] plus [[src/farmbench/runner/limits.ts#MAX_TOOL_CALLS_PER_ROUND]] bound payloads. [[src/farmbench/runner/tool-validation.ts#validateToolArgs]] validates schema shape.

## Failure classification

One classifier maps observable response evidence onto failure classes and policies.

[[src/farmbench/runner/failure-classification.ts#classifyFailure]] and [[src/farmbench/runner/failure-classification.ts#ResponseEvidence]] define the mapping. [[src/farmbench/runner/failure-classification.ts#NO_ACTION_POLICY]] pins passive-completion behavior.

## Session snapshots and perturbation

Batch rollback snapshots every mutable seam, and perturbation rewrites interface labels.

[[src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable]] and [[src/farmbench/runner/session-snapshot.ts#restoreSessionMutable]] implement transactional batches. [[src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES]] defines profiles and [[src/farmbench/runner/perturbation.ts#perturbationProfile]] resolves one.

## Results and provenance

Result records, usage normalization, provenance, labels, and sealing define published output.

[[src/farmbench/runner/results.ts#normalizeRunUsage]] normalizes usage and [[src/farmbench/runner/results.ts#createRunResultRecord]] builds a record. [[src/farmbench/runner/results.ts#buildResultProvenance]] binds provenance, with [[src/farmbench/runner/results.ts#verifySealedRunResultRecord]] checking seals. [[src/farmbench/runner/run-provenance.ts#RunProvenance]] and [[src/farmbench/runner/labels.ts#RunModeLabels]] carry mode identity.

## Scripted dispatch, competitors, play, stance

No-op dispatch, NPC arenas, human play, and stance cover the remaining runner surfaces.

[[src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears]] drives no-op years and [[src/farmbench/runner/competitors.ts#advanceCompetitorArena]] advances NPC farms. [[src/farmbench/runner/play.ts#PlaySession]] defines human play, and [[src/farmbench/runner/stance.ts#STANCES]] lists prompt-only stances.
