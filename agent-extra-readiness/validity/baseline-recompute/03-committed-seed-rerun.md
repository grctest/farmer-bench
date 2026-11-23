# Stage 3 — Committed-seed rerun

## Question

Does a `--seed 1` rerun actually reproduce the baseline run, and is the recompute wired into the gate?

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines:11` promises independent recomputation from a committed seed. `lat.md/simulation#Determinism:19-23` explains seed-addressed streams that make replays bit-identical. `lat.md/runner-scripts#Scripted farm driver:7-11` describes the deterministic driver and the committed reference. `lat.md/design-decisions#Determinism first:7-11` is the guarantee that wall-clock time is excluded from hashes.

## What works

- `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:213-230` is live and actually calls `runLifecycleDriver(baseline.driverId, baseline.seed, days)` for each `null`/`cash_out` row (217–221). It is not a notice-only seam.
- `src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver:743-892` dispatches `null` to `runPhaseLoop` (754–756) and `cash_out` to a prelude that calls `sell_machine` on every machine (844–857), both through the dispatcher by default (`executionPath = 'dispatcher'`, line 752).
- Determinism is observable: the probe reran `runLifecycleDriver('null','1',365)` and got `rerunDeterministic: true` with the same `finalHash 9ff92b120…`. The CLI `bun run farmbench run --seed 1` produced the same hash `9ff92b…` and `navCents 19358948` as the gate's recomputed row. `cash_out` recomputed to nav `16621422` hash `37b18651…`.
- Recomputes use 1460 ticks for a 365-day year, matching `lat.md/runner-scripts#Scripted farm driver:95` and the four-phase clock in `lat.md/simulation#Phase clock:7-11`.

## What is broken or missing for an AI agent

- **The rerun exists only on the validity-CLI path.** Its sole production caller is `scripts/validity-gates.ts:269` inside `--collect --baseline`. A plain `bun run check` (`package.json:15`) does not include `validity:gates`; `scripts/release.ts#RELEASE_COMMANDS:28-41` has no validity step. The gate can be completely skipped by normal release tooling.
- **No committed-seed guard.** The rerun accepts any seed the file supplies (Stage 1 / F2); the recorder of the baseline is not required to be the committed one.
- **No producer of baseline files.** `src/farmbench/validity/baselines.ts#runOperatorBaselines:31-50` and `#compareBaselines:74-92` are published helpers with **zero live callers** anywhere in `src/`, `scripts/`, or `tests/` (caller grep). The agent must hand-author the `--baseline` JSON; there is no `bun run baseline:emit`.
- **Heuristic not rerun.** The rerun loop only iterates `input.baselines`. `survivalistNavBySeed` is never recomputed (Stage 6 / F1), so only half the beatability claim is actually reproduced.

## Fix

1. Add `scripts/baseline-emit.ts` calling `runOperatorBaselines` for committed driver/seed pairs plus `runLifecycleDriver('survivalist', seed, days)`, writing the exact `--baseline` schema, and commit the artifact.
2. Wire `bun run validity:gates -- --collect --baseline <committed>` into `package.json:15 check` and `scripts/release.ts#RELEASE_COMMANDS`.
3. Reject seeds outside the committed manifest before the rerun loop; thread `days`/`ruleset` from the parsed input into `runLifecycleDriver`.

## Evidence citations

`src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate:204-237`, `#runOperatorBaselines:31-50`, `#compareBaselines:74-92`; `src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver:743-892`; `scripts/validity-gates.ts:258-276`; `package.json:15,40`; `scripts/release.ts#RELEASE_COMMANDS:28-41`; `lat.md/simulation#Determinism:19-23`; `lat.md/runner-scripts#Scripted farm driver:7-11`; `--seed 1` probe fields `measuredNull`, `measuredCashOut`, `rerunDeterministic`.
