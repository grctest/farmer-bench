# Stage 4 - Hash check

Is the recomputed finalHash compared to the supplied finalHash, with mismatch detected?

## Trace

`evaluateRecomputedBaselineReleaseGate` (`src/farmbench/validity/baselines.ts:265-272`):

```ts
if (
  measured.navCents !== baseline.navCents ||
  measured.finalHash !== baseline.finalHash
) {
  mismatches.push(`${driverId}:${seed} evidence mismatch (supplied nav=... hash=...; recomputed nav=... hash=...)`);
}
```

The supplied `finalHash` is compared by exact string equality against the measured hash, and a mismatch is pushed into `failures` (`:289`) and flips `pass` to false (`:287-288`).

## What works

- Exact equality, not a prefix or length check.
- The mismatch message carries both hashes, which makes the failure reviewable.
- The outcome is separately compared (`:273-277`).
- The test suite covers a fabricated NAV with the honest hash (`tests/unit/validity/recompute.test.ts:251-259`).

## What is broken or missing for an agent

1. The hash check is only reachable through `scripts/validity-gates.ts --baseline` (and the unwired `baseline-emit.ts --check`); it is not part of the V-gate report or the `farmbench` CLI, so an agent cannot invoke it directly.
2. A supplied hash that is not a valid digest is accepted by the parser (stage 2) and only fails here as a generic "evidence mismatch".
3. No test asserts hash-only mismatch with an honest NAV (the test tampers the NAV), so the hash branch is not independently covered.

## How to fix

- Expose the gate through the CLI/validity report.
- Validate the hash shape at parse time.
- Add a hash-only mismatch regression test.

## Evidence class

Source-verified. Runtime not re-probed.
