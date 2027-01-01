# Prompt: The season-orchestration attempt farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a season executes every declared seed-by-model attempt once, isolates failures, seals its attempt manifests, and resumes from a durable journal without re-running finished attempts**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the orchestration surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scoring.md#Season orchestration` — attempt ordering, prefetch/preflight, concurrency caps, manifest recording and median aggregation.
- `lat.md/season-workflows.md#Planning` — seed sets, replicates, run-count bounds and the 365-day horizon.
- `lat.md/season-workflows.md#Manifests and sealing` — attempt content hash, bundle seal and archive content seal.
- `lat.md/season-workflows.md#Progress and resume` — the JSONL journal, reusable manifests and run-config identity checks.
- `lat.md/validity-evidence.md#Capabilities and disclosure` — seed commitment and disclosure obligations.
- `lat.md/runner-internals.md#Session snapshots and perturbation` — the session span and perturbation identity an attempt carries.

From these documents first, understand how the season, the four-phase clock, the provider session and the public tool surface are supposed to work, and what once-only attempt execution and crash-safe resume are supposed to guarantee.

## 2. Audit objective

Audit season orchestration the way an operator runs it. Do not invoke a live model provider without explicit operator authorization; use the deterministic `ScriptedProvider` / `MockProvider` whenever a provider is needed. Use a fixed seed (for example `--seed 1`), a small run count (below and at `PILOT_OFFICIAL_N`), a replicate and a second model key. Run the season, interrupt or simulate an interruption, then resume from the data directory and confirm only unfinished attempts execute. The audit is not about farm profitability; it is about whether the orchestration, sealing and resume contract is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and record, not a no-op or notice-only result):

1. **Orientation** — can the operator configure models, seeds, replicates and run count; are the horizon and run-count bounds published and enforced?
2. **Planning** — trace `planSeasonAttempts`; are attempts expanded in deterministic order with a stable per-attempt effective seed?
3. **Preflight** — is `preflightProvider` run before any attempt, without a probe prompt, and does one failed preflight abort the matrix before any attempt runs?
4. **Dispatch** — trace `orchestrateSeason`; does it bound provider concurrency (`MAX_PARALLEL_RUNS_CAP` plus a per-provider semaphore), keep attempts in stable order, and associate results with declared attempts?
5. **Attempt execution** — trace `executeAttempt`; does it run the provider day, record `AttemptRunConfigIdentity`, and return the attempt, manifest and optional archive?
6. **Manifest sealing** — does `attemptContentHash` cover only the deterministic scored core while latency and telemetry stay outside the seal?
7. **Progress journal** — are `started` and terminal events appended with a durable write, and do malformed or wrong-season lines fail closed instead of being skipped?
8. **Resume identity** — does `readResumableManifests` re-derive `contentHash` and reject foreign, invalid or unsealed records; does resume refuse a changed horizon, difficulty, observability, perturbation, session span, or rules/catalog/scoring hash?
9. **Failure isolation** — does a harness exception or provider failure become a non-rankable attempt that still occupies its declared slot, is recorded once, and is not retried on resume?
10. **Evidence** — does a fixed-seed scripted season produce observable manifest and resume evidence that this path works, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the season, provider session and attempt machinery actually work as intended, or whether actions hit missing wiring, dead/duplicate helpers, or unguarded seams. Specifically verify:

- `src/farmbench/season/orchestration.ts#orchestrateSeason`, `#buildModelCostReports`, `#AttemptManifest`, `#AttemptRunConfigIdentity`
- `src/farmbench/season/manager.ts#planSeasonAttempts`, `#effectiveSeedFor`, `#assertCommonSeasonSeedSet`, `#commitEffectiveSeedSet`
- `src/farmbench/season/progress.ts#appendSeasonProgress`, `#readSeasonProgress`, `#readResumableManifests`
- `src/farmbench/season/manifests.ts#attemptContentHash`, `#sealManifestContentHashes`, `#createSeasonManifestBundle`, `#writeSeasonManifest`, `#readSeasonManifest`
- `src/farmbench/season/attempt.ts#executeAttempt`, `#attemptRunConfigIdentity`, `#AttemptHarnessFailure`
- `src/farmbench/providers/session.ts#runProviderDay`, `src/farmbench/providers/preflight.ts#preflightProvider`
- `src/farmbench/runner/limits.ts#MAX_PARALLEL_RUNS_CAP`, `src/farmbench/runner/semaphore.ts#ProviderSemaphore`
- Confirm `medianNavByModel` aggregates by provider **and** `modelKey` on the forced-liquidation basis, and that a failed/empty matrix throws rather than fabricating ranks.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Trace the read-only `get_season_manifest` path: does it expose a committed bundle and return `NOT_FOUND` when none exists?

## 5. Scope guardrails

Keep scope focused on benchmark orchestration and its observable evidence. Do not audit farm mechanics beyond what the season attempt path directly drives. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/season/season-orchestration-attempt-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the orchestration loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted-provider run showing the observed result.
