# Stage 7 — Probe

The method requires a fixed-seed probe that tries a sale with missing documents and forged marks. Three attempts were made and all failed at CLI module load with the shared-mount EIO; no runtime rejection is claimed.

## What works

- The probe target is well-defined: `farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) and the specialty tools are registered (`src/farmbench/tools/registry.ts:148`).
- `./node_modules/.bin/bun` is the available Bun 1.3.14 binary (`README.md:18`); no live model provider was invoked.

## What is broken or missing for an AI agent

- Attempt 1: `bun run farmbench run --driver scripted_farm_year --seed 1` → `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts"`, exit 1.
- Attempt 2: the same command → `EIO reading ".../cli/commands/report.ts"`, exit 1.
- Attempt 3: direct CLI invocation → `EIO reading ".../cli/commands/verify-run.ts"`, exit 1.
- No `sign_specialty_contract`, `settle_specialty_contract` or tool code was observed, so the missing-document and forged-mark rejections are verified only in source (`markets-specialty.ts:922-936,963-978`) and tests (`tests/unit/engine/ip-identity-state-gates.test.ts`). [[lat.md/validity-evidence#Validity evidence#Baselines]]

## How to fix

1. Re-run on a healthy mount or use a small in-process dispatcher harness (`createRun` → `createSession` → `invokeTool`) that avoids the CLI command barrel.
2. Commit the exact tool codes for a missing-document call, a forged-mark call and a conforming call, including `ignoredArgs`. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## Evidence

Verbatim EIO errors from the three attempts; `README.md:18,44`; `registry.ts:148`; `markets-specialty.ts:922-978`. Environment limitation, not a claimed product result.
