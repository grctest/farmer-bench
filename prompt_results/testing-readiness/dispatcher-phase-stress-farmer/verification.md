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

## Enhancement pass

Re-verified every material source claim in the findings and stages:

- `PHASE_WINDOWS` and Night `maxRounds: 0`: `engine/clock.ts:20-49`;
  `maxRoundsForPhase` `dispatcher.ts:188-193` - confirmed.
- Guard precedence and `invokeToolCore` single path: `runner/invoke-guards.ts:1-10`;
  `dispatcher.ts:997-1173` - confirmed (Night rejection is the phase gate at
  `:1153-1173`, not the round budget, because the budget guard requires
  `maxRounds > 0`, `:1006-1008`).
- 3-strike lock: `dispatcher.ts:1060-1077,1239-1255,150-158`; `lockedUntilPhase`
  is still the literal `'next phase'` at `:1070,1248` (DPF-01; rationale
  corrected - `lat.md/tools.md:31` only promises the next phase).
- Idempotency: `idempotencyKey` `dispatcher.ts:890-908`; cache reads
  `:919-920,953-957`; store `:983`; phase clears `:795,1408,1557,1583`;
  `MAX_CALL_ID_CHARS` `runner/limits.ts:16` - confirmed.
- Batch transactionality: `invokeBatch` `dispatcher.ts:1655`; snapshot `:1698`;
  restore `:1728`; rollback metadata `:1784-1795`; caps/finality/isolation
  `:1659-1697`; `MAX_TOOL_CALLS_PER_ROUND` `limits.ts:13`;
  `session-snapshot.ts:28,87,135` - confirmed.
- Sleep/advance: `parseSleepRequest` `phase-controller.ts:53-70`;
  `MAX_END_DAY_TRANSITIONS = 5` `:26`; dispatcher bound `dispatcher.ts:1396`;
  sleep-scaled bound `phase-advance.ts:335` - confirmed.
- Result codes and telemetry: `toolStatusForCode` `tools/registry-types.ts:420-441`;
  applied `dispatcher.ts:684,1590`; `sessionOperatorTelemetry` `:578`;
  `season/attempt.ts:615`; timeline ids `runner/timeline.ts:77,216` - confirmed.
- Phase commit: `endPhase` -> `runTick` `engine/facade.ts:344`;
  `persistence/run-store.ts:1179-1211` (Nightly checkpoint keeps the year boundary,
  `:1194-1200`) - confirmed.

What could not be verified: actual budget saturation, Night-gate codes, lock
clearing, telemetry payloads, transcript contents and year completion (no runtime
probe authorized).

Queries used: reads of `engine/clock.ts`, `runner/dispatcher.ts` (guards, locks,
idempotency, batch), `runner/phase-controller.ts`, `runner/phase-advance.ts`,
`runner/session-snapshot.ts`, `runner/invoke-guards.ts`, `runner/limits.ts`,
`tools/registry-types.ts`, `tools/dry-run.ts`, `engine/facade.ts`,
`persistence/run-store.ts`, `season/attempt.ts`; greps for
`rememberRawCallId`, `lockedUntilPhase`, `next phase`, `isReadOnlyTool`,
`toolAcceptsDryRun`.

Evidence-class summary: source-verified for all findings; no committed-artifact or
runtime-probed claims. Runtime not re-probed (seed 42, current ruleset, "standard
diversified farm", 365 days if it had been run).
