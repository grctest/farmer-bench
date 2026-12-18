# Stage 8 — Evidence and settlement: does a fixed-seed 365-day year show the hub gating every mutation, or is it cosmetic?

Prompt stage: §3.8 "Evidence and settlement — does a fixed-seed 365-day year produce observable evidence that the hub gates every mutation, or is the hub cosmetic?"

## Constraint on this report

The runner brief forbids running a season simulation. No `--seed 1` 365-day probe was executed, and this document claims no observed score, NAV or hash. It instead traces what such a run *would* exercise and what evidence it would leave, which the prompt accepts as the alternative form of evidence.

## The fixed-seed 365-day path, traced

- Horizon: `SEASON_HORIZON_DAYS = DAYS_PER_CROP_YEAR` (`src/farmbench/season/manager.ts`, :9) = 365 (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`), 1,460 ticks at four phases.
- Seed: `resolveSeed` returns the fallback in fixed mode (`src/farmbench/settings.ts`, :85-90), and the CLI fallback is `'1'` (`src/farmbench/cli/commands/run.ts`, :261-262), so `--seed 1` is the reproducible default posture.
- Attempt setup: `executeAttemptInner` calls `createRun` with the attempt seed (`season/attempt.ts`, :476-485), computes `targetAbsoluteDay = startAbsoluteDay + days` (:491), opens a managed run with `snapshotMode: 'nightly'` (:506-507) and creates a dispatcher session (:511-524).
- Day loop: `runProviderDay` (`providers/session.ts`, :587) per day; model calls go through `invokeBatch`/`invokeTool` (:1191, :1339, :1364); each mutating call is hub-checked (`dispatcher.ts`, :1618-1640).
- Phase loop: every phase end goes through `endPhase` -> `runTick` (`phase-advance.ts`, :109-116, :229-271; `facade.ts`, :329-347; `tick.ts`, :83-120).
- Termination: `scoreFarmRun(openingState, session.run.state, farmOutcome)` (`season/attempt.ts`, :632), terminal settlement posting (:636-639), then the terminal snapshot (:739-743), manifest (:764-769) and archive (:770-773).

## What such a run would prove (static evidence)

1. **The hub is not cosmetic on the tool boundary.** Every one of the thousands of mutating calls in the year passes `assertStateInvariants` before commit; a handler returning invalid state is refused and the session keeps its previous state. The gate is in the single dispatch path (`invokeToolCore`), not in a rarely used branch.
2. **The Night settlement is checked.** Every day's Night output is validated by the pre-check on the following advance (`facade.ts`, :333), and the post-tick hub runs on the Night->Morning tick (`tick.ts`, :117).
3. **Persisted evidence is checked on read.** Nightly snapshots are read back through `parseSnapshotRow` (hub + digest) by resume/replay/verify, and the manifest is re-verified by `verifyRunManifest` + `assertStateInvariants` (`run-manifest.ts`, :107-124; `cli/commands/verify-run.ts`, :27-47; `_elysia/app/src/routes/runs.ts`, :876-895).
4. **The score is sealed with provenance.** `AttemptManifest` carries `stateHash`, `openingNavCents`, `navCents`, basis, usage and provenance; `attemptContentHash` and `archiveSeal` bind them (`season/manifests.ts`), and rankability excludes failures and harness errors (`runner/rankability.ts`).

## What is missing or broken

1. **The terminal score is not hub-checked (HUB-01).** `scoreFarmRun` at `attempt.ts:632` runs on the in-memory state; the final snapshot at :739 and the manifest at :764 are written without validation. For a `completed` attempt the last transition was the validated Night->Morning tick, so the exposure is small. For `round_budget`, `provider_failure`, `interrupted`, `context_overflow` or a mid-day `agent_failure`, the terminal state may come from a day-phase tick that only passed `assertSummaryInvariants`. The dashboard path avoids this by re-reading the snapshot in `scoreRunAtStop` (`run-store.ts`, :430-451); the season path does not.
2. **Validation cadence is once per day (HUB-02).** A 365-day season performs 365 full-hub tick validations out of 1,460 ticks; the documented `FARMBENCH_VALIDATE=always` switch is not wired into season attempts or the CLI (`attempt.ts:476-485`, `cli/commands/run.ts:124`, `settings.ts:212`).
3. **No boundary evidence records the hub decision.** Tool envelopes carry `stateHash`/`navCents` and statuses, but not which invariant tier ran or its result; the transcript records only the error code. A 365-day run leaves no aggregated "hub ran here and passed" artifact beyond the absence of rejections. That makes the guarantee auditable only indirectly (by replaying with `FARMBENCH_VALIDATE=always`, which the season path currently ignores).
4. **`--seed 1` reproducibility is real but not probe-backed in this audit.** The seed plumbing is deterministic, but without running the season I cannot show byte-identical hashes; I cite the deterministic RNG contract (`lat.md/simulation.md#Determinism`) instead.

## How to settle it with a real run (for the operator)

1. Patch (or configure) the season path to pass `validateAlways: true`, then run `farmbench season --seed 1 --runs 1` (or the dispatcher no-op year) and compare the sealed manifest and archive hash against a second identical run.
2. Re-run with `FARMBENCH_VERIFY_CACHE=1` to make in-place mutation of cached subtrees throw (`src/farmbench/core/canonical.ts#isCacheVerificationEnabled`).
3. Verify the produced run with `farmbench verify-run <dir>`: it runs the hub before the manifest and archive checks.
4. Inspect the attempt manifest for `harnessErrors`; a clean year must have none. A non-empty list on a rankable attempt is a contradiction worth investigating.

## Verdict for this stage

The hub is not cosmetic: it gates every tool commit, every snapshot read and the Night-close tick, and the failure paths are typed and observable. But the evidence a 365-day run would produce is weaker than the prompt's standard in three ways: the daily cadence, the unvalidated terminal score, and the absence of per-boundary hub evidence. Those are HUB-01, HUB-02 and HUB-03 in `findings-and-fixes.md`.
