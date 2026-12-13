# Stage 7 - Release decision

Trace the recomputed-baseline release gate; does it fail closed on an unverified claim?

## Trace

- `scripts/validity-gates.ts#runCollection` (`:616-628`): when `--baseline` is present, it parses the file (or uses `COMMITTED_BASELINE_GATE_INPUT` for `committed`) and awaits `evaluateRecomputedBaselineReleaseGate(parsed)`.
- `:667-688`: `publishable = report.publishable && verifiersSatisfied && performanceParity.pass`; then `if (baselineGate !== undefined && !baselineGate.pass) return 1`.
- `scripts/release.ts:140-157` passes `--baseline committed` in the release validity step.

## What works

- The baseline gate fails closed: a mismatched supplied NAV/hash, a missing heuristic, or an unavailable recompute all set `pass: false`, and `runCollection` returns nonzero regardless of the other gates (`scripts/validity-gates.ts:666-706`).
- The gate is a real consumer of the recomputed values, not just a report.

## What is broken or missing for an agent

1. **The flag is optional.** `--baseline` is parsed only if present (`:616-628`); without it no baseline check runs and the collection can return 0. The `farmbench validity`/`publish` CLI has no baseline option at all (`src/farmbench/cli.ts:45-46`), so publication can approve with zero baseline evidence.
2. **No V-gate represents it.** V1-V13 do not include a baseline gate; `validityReleaseReport(evidence)` cannot see baseline results, so `publishable` is independent of them.
3. **The committed input cannot pass** (stage 5), so the release step's baseline check currently fails by arithmetic even when nothing regressed.
4. `--baseline committed` is the only place the committed constant is consumed; the emitter script is unwired (stage 3).

## How to fix

- Add baseline evidence as a mandatory section (e.g. extend V11 or add a gate id) so `validityReleaseReport` includes it.
- Recompute the committed baseline values.
- Wire `baseline:emit` and commit the artifact.

## Evidence class

Source-verified. Runtime not re-probed.
