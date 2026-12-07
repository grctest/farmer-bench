# Stage 4 — Hash check

Is the recomputed finalHash compared to the supplied finalHash, with mismatch detected?

## Trace

- For operator baselines, the gate compares both `measured.navCents !== baseline.navCents` and `measured.finalHash !== baseline.finalHash`, and separately `measured.outcome !== baseline.outcome`, pushing descriptive mismatches (`src/farmbench/validity/baselines.ts:265-277`).
- A hash or NAV mismatch makes `pass` false (`baselines.ts:285-290`).

## Gap

The survivalist heuristic is verified by NAV only (within `HEURISTIC_NAV_TOLERANCE_CENTS = 1`, `baselines.ts:104, 324-329`); its finalHash is never part of the input or the comparison. A heuristic that reproduces NAV but with a different terminal state would pass (BASE-03).

## Gate

Effective for operator baselines; hash-unverified for the heuristic.
Evidence class: source-verified.
