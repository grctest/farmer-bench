# Stage 5 — Profit

Question: does a fixed-seed spike year settle a real loss versus a counterfactual seed
without the spike?

Verdict: **Functional** by source reach; magnitude **not re-probed**.

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Crop loss | flowering heat factor (`agronomy.ts:1804`, `timing-curves.ts:699-717`) | source-verified |
| Livestock loss | heat intake + thermal mortality (`livestock-tick.ts:838`, `:802-817`, `:939-945`) | source-verified |
| Worker loss | heat injury rate (`labor-system.ts:798`, `safety-system.ts:58-76`) | source-verified |
| Aggregate value | `computeNav` (`src/farmbench/engine/scoring.ts:777`) | source-verified |
| Counterfactual | a different seed shifts spike days (`weather.ts:1357-1372` seeded) | source-verified |

## Per-stage trace

- A spike day raises `tMaxC`, which lowers flowering yield on flowering fields, lowers livestock intake, and raises worker injury probability.
- Each leg maps to a persisted loss or cost that `computeNav` values.
- A counterfactual seed without a spike on the sensitive day produces the same day without the uplift, so the difference is attributable to the seeded spike.
- Source arithmetic proves the sign (spike can only raise losses at fixed management), not the dollar magnitude.

## Notes

No 365-day replay was run (brief forbids dispatching the model/tests). The economic result is
source-reachable but unmeasured; see [verification.md](verification.md).
