# Stage 7 — Release decision

Trace the recomputed-baseline release gate; does it fail closed on an unverified claim?

## Trace

- `pass` is `gate.pass && mismatches.length === 0 && heuristicFailures.length === 0` (`src/farmbench/validity/baselines.ts:285-290`).
- `gate.pass` itself requires at least one baseline id and zero beatability failures (`baselines.ts:232-236`).
- `scripts/validity-gates.ts` exits `1` when `baselineGate !== undefined && !baselineGate.pass` (`scripts/validity-gates.ts:687`).
- The release command passes `--baseline committed` (`scripts/release.ts:140-157`), and `release-check.ts` fails if that flag is removed (`scripts/release-check.ts:84-99`).

## Assessment

Fail-closed and release-enforced. An empty baseline list cannot pass (`baselineIds.length > 0`). Provided the committed input's seeds/hashes are current, a drift in any baseline blocks the release.
Note: the self-check path only evaluates the gate when `options.baseline` is set (`scripts/validity-gates.ts:389-391, 407-411`); the release path always sets it.

## Gate

Effective and settled. Evidence class: source-verified.
