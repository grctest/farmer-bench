# Verification: dispatcher / phase-budget stress

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. **Runtime: not re-probed.** No dispatcher probe was authorized.

## What was verified (source-verified)

- Guard precedence is documented and centralized
  (`runner/invoke-guards.ts:1-10`); `invokeToolCore` is the single path
  (`dispatcher.ts:997`).
- Phase round limits come from `PHASE_WINDOWS`
  (`engine/clock.ts:20`, `dispatcher.ts:188-192`).
- 3-strike lock sets `lockedCalls` and returns `LIMIT_REACHED`
  (`dispatcher.ts:1062-1072,1240-1250`); concrete recovery data is computed by
  `phaseLockRecovery` (`:150-158`), while `lockedUntilPhase` is a literal.
- Idempotency keys are content-addressed by name/args/callId
  (`dispatcher.ts:889-890`).
- `invokeBatch` snapshots and restores session state on failure
  (`dispatcher.ts:1698,1728`) and marks rolled-back calls (`:1784-1793`).
- Batch caps: 12 calls (`limits.ts:13`), final phase-advance, isolated exams
  (`dispatcher.ts:1659-1697`).
- `parseSleepRequest` bounds wake days to 2..30
  (`phase-controller.ts:53-70`); `MAX_END_DAY_TRANSITIONS = 5` (`:26`).
- `toolStatusForCode` maps codes to the five statuses
  (`tools/registry-types.ts:423-441`).
- Phase commits go through `endPhase → runTick` (`facade.ts:344`) and the run
  store transaction (`persistence/run-store.ts:1181-1202`).

## What was not verified

- Actual round-budget exhaustion, Night-gate rejection codes, lock clearing at
  the next phase, telemetry payloads, transcript contents, and post-stress year completion.
- No state hashes were captured (no run was executed).

## Queries used

- `grep` over `src/farmbench` for
  `PHASE_WINDOWS|invokeToolCore|invokeBatch|sessionOperatorTelemetry|idempotency|parseSleepRequest|MAX_END_DAY_TRANSITIONS|validateToolArgs|toolStatusForCode|invokeDryRun|lockedUntilPhase`.
- Reads of `runner/limits.ts`, `runner/invoke-guards.ts`,
  `runner/phase-controller.ts`, `runner/dispatcher.ts` (batch/lock sections),
  `tools/registry-types.ts` (status mapping), `engine/tick.ts`.

## Evidence summary

The plumbing is implemented and internally consistent except for the constant
`lockedUntilPhase` and the rollback relabeling. Runtime behavior remains
unverified in this environment.
