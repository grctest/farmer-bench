# Stage 7 — Probe

The method requires a fixed-seed probe comparing an in-spec and out-of-spec lot. Three attempts were made and all failed at CLI module load with the shared-mount EIO; no cash delta is claimed.

## What works

- The probe target is defined: `farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`); `./node_modules/.bin/bun` is the available Bun 1.3.14 binary (`README.md:18`).
- A committed `specialty_ip_malting_sale` scenario exists in `docs/reference/scripted-year-baseline.json:145-173` with tool codes, but it calls `get_malting_n_guidance` and `sell_spot` for corn (`src/farmbench/runner/scripted.ts:1089-1100`), so it is not the required comparison.

## What is broken or missing for an AI agent

- Attempt 1: `bun run farmbench run --driver scripted_farm_year --seed 1` → `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/leaderboard.ts"`, exit 1.
- Attempt 2: same command → `EIO reading ".../cli/commands/report.ts"`, exit 1.
- Attempt 3: direct CLI invocation → `EIO reading ".../cli/commands/verify-run.ts"`, exit 1.
- No `settle_specialty_contract` call, cash delta or quality delta was observed. The in-spec/out-of-spec cash distinction is verified only from source (`src/farmbench/engine/specialty-contracts.ts:458-480`, `markets-specialty.ts:1208-1229`) and unit tests (`tests/unit/tools/wave-b-premiums.test.ts`). [[lat.md/validity-evidence#Validity evidence#Baselines]]

## How to fix

1. Re-run on a healthy mount or through an in-process dispatcher harness that stages two barley lots with different persisted reports and settles both through `settle_specialty_contract`.
2. Commit the observed `payableCents`, `grade`, `cashCents` and tool codes for both lots. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## Evidence

Verbatim EIO errors from the three attempts; `README.md:18,44`; `docs/reference/scripted-year-baseline.json:145-173`; `src/farmbench/runner/scripted.ts:1089-1100`. Environment limitation, not a fabricated product result.
