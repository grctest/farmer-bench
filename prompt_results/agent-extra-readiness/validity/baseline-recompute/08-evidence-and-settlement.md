# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce observable evidence that baselines were recomputed?

**Yes through the validity script (source-verified).**

- `--baseline committed` re-runs `null`, `cash_out` and `survivalist` on seed 1
  for 365 days and returns `{pass, baselineIds, failures}` plus measured
  mismatch strings.
- The result is printed under `baselineGate` in the collection JSON and written
  to `--out` (validity-gates.ts:686-703).
- In `dist/release.json`, `baselineGate` is copied from the collection artifact
  when present (release.ts:506-508), so the verdict travels with the published
  release record.

## Is supplied evidence authoritative?

No for the recomputed path: supplied NAV/hash/outcome are compared against a
fresh run and the measured survivalist NAV is what the beatability check uses.
Yes for `evaluateBaselineReleaseGate` used alone (public API).

## Settlement

The gate posts no cash and mutates no farm state - it only runs drivers and
compares outputs. Its consequence is the release step exit code.

## Coverage limits

- Only seed 1 is committed for the survivalist heuristic.
- Two baseline drivers are covered (`null`, `cash_out`); the other lifecycle
  drivers have provisional bands in `DRIVER_BANDS` but no baseline gate rows.
