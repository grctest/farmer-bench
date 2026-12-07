# Verification - locks-deadlines-dry-run farmer

## Fixed setup

- Seed: 42; current ruleset; opening scenario "standard diversified farm"; horizon 365 days.
- Runtime: **not re-probed**.

## What was verified (source-verified)

- Three-strike lock and `lockedUntilPhase` metadata (`src/farmbench/runner/dispatcher.ts`, 1239-1255, 1592-1597; `#phaseLockRecovery` 150-159).
- `phaseLocks` reach the agent only through `get_observation` telemetry (`tool-codes.ts`, 121-143; `dispatcher.ts`, 1539-1545, 597-618).
- Deadlines are assembled into the observation every round (`observe.ts`, 2485, 3520; `observe-views.ts`, 3459-3475).
- Dry-run admission (`registry.ts#toolAcceptsDryRun`, 229-232) and preview isolation of state/args (`tools/dry-run.ts`, 27-68).
- Context is not cloned during preview (`dry-run.ts`, 36 vs `dispatcher.ts`, 1438-1454).
- Duplicate `DRY_RUN_DOMAINS` (`registry.ts`, 214-226; `input-schema-fallbacks.ts`, 317-329).

## What was NOT verified

- No 365-day run or dispatcher probe was executed.
- The three-strike lock was not observed at runtime.
- Dry-run context mutation was not reproduced (no live dry-runnable context writer found).

## Search queries used

- `lockedUntilPhase` over `src/farmbench`.
- `phaseLocks|PhaseLockView` over `src/farmbench`.
- `DRY_RUN_DOMAINS|toolAcceptsDryRun` over `src/farmbench/tools`.
- `invokeDryRun|withDryRun` over `src/farmbench`.
- `context?.gridWorld` over `src/farmbench`.

## Evidence summary

| Claim | Class | Source |
|---|---|---|
| Lock metadata on rejection | source-verified | dispatcher.ts 1246-1250 |
| Locks not in default briefing | source-verified | tool-codes.ts 121-143 |
| Deadlines in observation | source-verified | observe.ts 3520 |
| State/args cloned in preview | source-verified | dry-run.ts 34-35 |
| Context shared in preview | source-verified | dry-run.ts 36 |
| Duplicate domain sets | source-verified | registry.ts 214; input-schema-fallbacks.ts 317 |
