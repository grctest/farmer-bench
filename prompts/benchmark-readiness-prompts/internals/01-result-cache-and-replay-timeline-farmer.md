# Prompt: The result-cache and replay-timeline farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: observations and NAV reuse one cache keyed by state identity, transcripts stay bounded and exact, and replay timelines expose committed state without re-running the engine**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the runner-internals surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/runner-internals.md#Turn transcripts` — transcript records, current-day slicing and bounded result payloads.
- `lat.md/runner-internals.md#Phase control and reflection` — the four-phase clock, reflection windows and sleep/wake.
- `lat.md/runner-internals.md#Guards, limits, and validation` — guard order, limits and schema validation.
- `lat.md/runner-internals.md#Failure classification` — provider/agent failure classification and `NO_ACTION_POLICY`.
- `lat.md/runner-internals.md#Session snapshots and perturbation` — batch rollback and perturbation profiles.
- `lat.md/runner-internals.md#Results and provenance` — the seed-free result card and its seal.
- `lat.md/runner-internals.md#Concurrency and commit helpers` — phase commit, transcript slicing and grid snapshots.
- `lat.md/runner-internals.md#Observation and result caching` — the WeakMap cache, delta baseline and bounded previews.
- `lat.md/runner-internals.md#Replay timelines and perturbation` — replay frames, seeking and frame diffs.
- `lat.md/runner-internals.md#Scripted recovery` — scripted machinery recovery and cash reserve.

From these documents first, understand how a session commits, caches, classifies and replays, and what "replay reads committed state, never re-runs" must guarantee.

## 2. Audit objective

Audit the runner-internals path with a small fixed-seed dispatcher session. Do not invoke a live model provider; use scripted providers or direct dispatcher calls. Exercise: a read before and after a state change (cache invalidation), `get_observation({mode:'delta'})`, an oversized tool result, a failed batch rollback, a three-strike guard lock, a reflection window, a multi-day sleep, a perturbed call round-trip and a timeline build/seek. Confirm cached views cannot mix states and that replay never invokes the engine or exposes the seed. The audit is not about farm profitability; it is about whether caching, transcript integrity and replay are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real cache/commit/frame effect, not a notice-only result):

1. **Transcripts and previews** — do `recordTranscriptEntry`, `currentDayTranscript`, `boundToolResultData` and `MAX_TRANSCRIPT_ENTRIES` / `MAX_TOOL_RESULT_BYTES` cap and hash telemetry honestly?
2. **Observation cache** — does `cachedObservation` key by state identity plus options, evict FIFO at the limit, and (under `FARMBENCH_VERIFY_CACHE`) throw on in-place mutation? Is `NAV_CACHE` invalidated correctly?
3. **Delta baseline** — does `observationWithSessionContext` return only changes for `mode:'delta'`, and only for read-only tools?
4. **Phase control** — do `advanceSessionPhase`, `advanceInteractivePhase`, `advanceSleepDays` and `MAX_END_DAY_TRANSITIONS` bound sleep and handle bankruptcy freeze correctly?
5. **Reflection** — do `rememberReflectionResolution`, `phaseRoundKey` and `phaseRoundsUsed` avoid re-resolving reflections?
6. **Guards and limits** — does `validateToolArgs` enforce schema shape, ignored-argument policy and `MAX_ARGS_BYTES`, with the documented guard order?
7. **Failure classification** — do `classifyFailure`, `classifyProviderFailure`, `failureClassForAttempt` and `NO_ACTION_POLICY` map outcomes without collapsing distinct categories?
8. **Session snapshots and perturbation** — do `snapshotSessionMutable`/`restoreSessionMutable` roll back a rejected batch, and do `applyPromptPerturbation`/`translatePerturbedCall` preserve canonical calls for all profiles?
9. **Results and provenance** — does `createRunResultRecord` stay seed-free, and does `assertPublicArtifactDisclosesNoSeed` fail closed without a derived seed set?
10. **Concurrency and commits** — do `ProviderSemaphore` acquisition/release, `commitSessionPhase`, `snapshotSessionGrid` and `flushSessionTranscript` prevent double/lost transcript lines?
11. **Replay timeline** — does `buildFullReplayTimeline` merge day logs/events/transcripts deterministically, and does `seekCursor`/`formatFrameDiff` expose frame deltas without re-running?
12. **Scripted recovery** — does `recoverScriptedMachinery` / `borrowScriptedOperatingReserve` tolerate only its documented codes and throw otherwise?
13. **Evidence** — does a fixed-seed session produce observable evidence for caches, rollback and replay, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether each helper is wired and enforces its contract. Specifically verify:

- `src/farmbench/engine/observe.ts#cachedObservation`, `#observationCacheKey`; `src/farmbench/engine/facade.ts#NAV_CACHE`
- `src/farmbench/runner/dispatcher-transcript.ts#recordTranscriptEntry`, `#currentDayTranscript`, `#boundToolResultData`, `#observationWithSessionContext`, `#estimateJsonBytes`
- `src/farmbench/runner/phase-advance.ts#advanceSessionPhase`, `#advanceInteractivePhase`, `#advanceSleepDays`, `#phaseRoundKey`, `#phaseRoundsUsed`, `#rememberReflectionResolution`
- `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/runner/limits.ts#MAX_ARGS_BYTES`, `#MAX_TOOL_RESULT_BYTES`, `#MAX_TRANSCRIPT_ENTRIES`
- `src/farmbench/runner/failure-classification.ts#classifyFailure`, `#classifyProviderFailure`, `#failureClassForAttempt`, `#NO_ACTION_POLICY`
- `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`, `#restoreSessionMutable`; `src/farmbench/runner/perturbation.ts#PERTURBATION_PROFILES`, `#applyPromptPerturbation`, `#translatePerturbedCall`
- `src/farmbench/runner/session-commit.ts#commitSessionPhase`, `#snapshotSessionGrid`, `#flushSessionTranscript`; `src/farmbench/runner/semaphore.ts#ProviderSemaphore`
- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline`, `#seekCursor`, `#formatFrameDiff`
- `src/farmbench/runner/scripted-recovery.ts#recoverScriptedMachinery`, `#borrowScriptedOperatingReserve`
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on runner internals: transcripts, caches, phase control, guards, commits and replay. Do not audit farm mechanics beyond what these seams expose. Do not weaken a limit, guard or cache check; report the gap instead. Expected rejections (stale cache key, rollback, limit) are successful outcomes; a silent pass is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/internals/result-cache-and-replay-timeline-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the runner-internals loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a small fixed-seed dispatcher exercise showing the observed result.
