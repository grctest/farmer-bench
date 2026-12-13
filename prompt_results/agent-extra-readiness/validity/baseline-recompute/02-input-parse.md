# Stage 2 - Input parse

Trace parsing the baseline gate input; are NAV and finalHash treated as claims to verify?

## Trace

`parseBaselineGateInput` (`src/farmbench/validity/baselines.ts:147-203`):

- Requires a JSON object, a `baselines` array and a `survivalistNavBySeed` object (`:151-166`).
- Each baseline must have `driverId` in `null`/`cash_out`, a non-empty seed, a finite numeric `navCents`, a string `finalHash` and a string `outcome` (`:167-192`).
- Each survivalist NAV must be a finite number (`:193-201`).
- It returns the values unchanged - as claims.

## What works

- Malformed evidence throws instead of passing (`:151-166,179-189,197-199`).
- The parsed values are not used as truth by the strict gate: `evaluateRecomputedBaselineReleaseGate` re-runs the drivers and uses its own measured values for beatability (`:245-291`).
- Callers: `scripts/validity-gates.ts:623` and `scripts/baseline-emit.ts:68-71,83`; tests exercise null/empty inputs (`tests/unit/validity/scoring-validity.test.ts:496-499`).

## What is broken or missing for an agent

1. `finalHash` is only required to be a string, not a non-empty hex digest; a garbage hash is accepted at parse and then fails at recompute (fail-closed, but a late and less specific failure).
2. Duplicate `(driverId, seed)` rows are accepted and re-run twice.
3. Unknown extra keys are ignored, so a misspelled field silently becomes missing (e.g. `survivalistNavByseed` -> TypeError, fine; but `finalhash` -> "baseline is invalid").
4. `parseBaselineGateInput` is exported but no production caller feeds it from `farmbench` itself - only scripts (stage 1).

## How to fix

- Validate `finalHash` as a 64-char lowercase hex string and `outcome` against the known outcome union.
- Reject duplicate `(driverId, seed)` pairs.
- Reject unknown keys.

## Evidence class

Source-verified. Runtime not re-probed.
