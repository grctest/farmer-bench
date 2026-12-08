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

## Enhancement pass

Re-verified every material claim against current source using `read`/`grep`/`glob` only (no bash, no runtime, no `bun test`, no lat CLI).

- Confirmed: BASE-01 (`baselines.ts:210-237`; caller `:281`; barrel `public/ops-validity.ts:12-16`), BASE-02 (`baselines.ts:147-203`; `scripts/validity-gates.ts:618-628`), BASE-03 (`baselines.ts:294-333`), BASE-04 (`baselines.ts:104`, `:252`, `:266`, `:324-329`).
- Corrected: BASE-04 scope - `scripts/baseline-emit.ts:75-82` records `days` in the artifact, but `parseBaselineGateInput` drops it and `baseline-emit.ts:71` passes a CLI override, so the horizon is discarded rather than unrecorded.
- New: none. The `recomputeSurvivalistNav` override seam is folded into BASE-01's improved fix rather than counted separately (the test at `tests/unit/validity/recompute.test.ts:241-250` uses it to make the gate pass).
- Stale references: none; all cited lines still resolve.
- Not re-probed: the baseline rerun and the 365-day season; no dispatcher probe was authorized.

Queries used: `evaluateBaselineReleaseGate|evaluateRecomputedBaselineReleaseGate` over `*.ts`; `baseline|validity:gates` in `scripts/release.ts`; `baseline` in `scripts/release-check.ts`; `days|--days|--check` in `scripts/baseline-emit.ts`.

Evidence-class summary: source-verified 4; committed-artifact 1 (the reference baseline artifact); runtime-probed 0; historical 0.
