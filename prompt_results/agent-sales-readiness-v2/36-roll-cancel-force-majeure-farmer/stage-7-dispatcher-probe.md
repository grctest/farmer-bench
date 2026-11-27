# Stage 7 — Dispatcher probe

The method requires one fixed-seed dispatcher/driver probe calling the three tools under `--seed 1`. Three attempts were made and all failed at module load with the shared-mount EIO predicted by the brief; no runtime result is claimed.

## What works

- The probe command and tool surface are correctly addressed: `package.json#scripts.farmbench` resolves to `bun src/farmbench/cli.ts`, and the CLI driver path is `farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`).
- The available binary is `./node_modules/.bin/bun` (Bun 1.3.14, `README.md:18`); `/workspace/.tools/bun` referenced by older audits does not exist in this workspace.
- No live model provider was invoked; only deterministic CLI drivers were attempted.

## What is broken or missing for an AI agent

- Attempt 1: `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` printed the resolved command then `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts"`, `Bun v1.3.14`, exit 1.
- Attempt 2: the same command failed with `EIO reading ".../cli/commands/report.ts"`, exit 1.
- Attempt 3: `./node_modules/.bin/bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-run.ts"`, exit 1.
- No tool call, ledger posting, contract mutation or score was observed, so reachability of `roll_forward_contract`, `cancel_forward_contract` and `claim_force_majeure` is source-verified only (registration at `src/farmbench/tools/registry.ts:184-186`, handlers at `advanced-systems.ts:885,1032,1177`). [[lat.md/validity-evidence#Validity evidence#Baselines]]

## How to fix

1. Re-run the probe when the shared 9p mount is healthy (or on a local checkout) and commit the exact stdout, including the three tool codes.
2. Prefer a small in-process dispatcher harness (`createRun` → `createSession` → `invokeTool`) that avoids loading the full CLI command barrel, which is what the EIO is hitting.

## Evidence

Verbatim errors from the three attempts above; `package.json#scripts.farmbench`; `README.md:18,44`; `src/farmbench/tools/registry.ts:184-186`; `src/farmbench/tools/registry/advanced-systems.ts:885,1032,1177`. This is an environment limitation, not a fabricated product result. [[lat.md/validity-evidence#Validity evidence#Baselines]]
