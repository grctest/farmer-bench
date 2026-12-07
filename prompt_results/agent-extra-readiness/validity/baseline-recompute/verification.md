# Verification

## What was verified

- `evaluateRecomputedBaselineReleaseGate` re-runs every operator baseline and the survivalist heuristic from their seeds and compares NAV/hash/outcome (`src/farmbench/validity/baselines.ts:245-333`).
- The release workflow passes `--baseline committed` and runs it before golden (`scripts/release.ts:140-157`); `scripts/release-check.ts:84-99` enforces the flag.
- Failure exits nonzero (`scripts/validity-gates.ts:687`).
- `parseBaselineGateInput` performs shape validation only; verification is deferred (`baselines.ts:147-203`).

## What was not verified

- No runtime execution: bash is prohibited and the audit brief forbids bun test, the check chain, model providers and the lat CLI. Every verdict is `source-verified`.
- The committed baseline hashes were not recomputed at HEAD; if the engine changed since they were pinned, `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` would report mismatches. This is by design a drift sentinel and was not re-probed.
- The `--seed 1` dispatcher probe was not run.

## Searches performed

- `evaluateRecomputedBaselineReleaseGate|evaluateBaselineReleaseGate|parseBaselineGateInput|COMMITTED_BASELINE_GATE_INPUT` over `*.ts` → release script, public barrel, tests.
- `baseline|validity-gates` in `scripts/release.ts` → `--baseline committed` wiring.

## Evidence summary

- source-verified: 4 findings (BASE-01..04).
- committed-artifact: reference baseline prose from `lat.md/validity-evidence.md`.
- runtime-probed: 0.
- historical: 0.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days (audit brief); baseline artifact pinned at seed 1. Runtime: **not re-probed**.
