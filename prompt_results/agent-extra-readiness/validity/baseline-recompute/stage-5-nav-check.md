# Stage 5 — NAV check

Is the recomputed NAV compared to the supplied NAV, with mismatch detected?

## Trace

- Operator baseline NAV is compared with exact equality (`measured.navCents !== baseline.navCents`, `src/farmbench/validity/baselines.ts:266`).
- Heuristic NAV is compared with a 1-cent tolerance (`Math.abs(supplied - measured) > HEURISTIC_NAV_TOLERANCE_CENTS`, `baselines.ts:324-329`).
- After heuristic verification, `evaluateBaselineReleaseGate` requires the verified heuristic NAV to strictly beat each operator baseline NAV (`baselines.ts:221-231`).

## Assessment

Both comparisons are live and can block. The mixed exact/tolerant policy is inconsistent but conservative for the operator rows (BASE-04). The beatability decision uses the *recomputed* heuristic NAV (`verifiedNav`), not the supplied one (`baselines.ts:279-284`), which closes the trust gap.

## Gate

Effective. Evidence class: source-verified.
