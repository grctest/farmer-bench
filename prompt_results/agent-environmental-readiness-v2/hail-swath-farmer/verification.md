# Verification

What was checked for the hail-swath lens, and what was not.

## Method

- Static inspection of `lat.md/weather.md`, `lat.md/spatial-realism.md`,
  `lat.md/crops.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` and the
  cited source symbols.
- Repository-wide text search (`grep`) over `src/farmbench` for the hail
  symbols to find every writer/reader pair.
- **No code was executed.** Shell execution is forbidden in this run, so no
  seed was played and no test was run. Findings are static wiring claims, not
  observed outcomes.

## What was confirmed

- `hailSwathIntensity` returns 0 outside the band (`weather.ts:1553`), but
  `agronomy.ts:1717-1722` applies a 0.3 background share when hail is active.
- `hailDamageFactor` max loss equals the stage weight (≤0.85), below the
  published `stageDependentLoss` band 0.4–1.
- `grid-tick.ts:632` passes `hailActive ? 1 : 0` as the swath probability.
- `set_field_microclimate` has no cash posting and writes `hailRiskMultiplier`
  and `locationM`.
- The band test at `weather.ts:1554` is unreachable.

## What could not be verified statically

- The realised number of hail days and the spread of per-field losses on
  `--seed 1` (needs a played season).
- Whether the grid and agronomy swaths differ numerically for the same
  field/day (would need execution of both functions).

## Recommended checks before relying on the fixes

1. On `--seed 1`, log per-field `hailFieldIntensity` on a hail day and confirm
   out-of-swath fields are exactly 0 after HS-01.
2. Call both swath functions for the same field/day and assert equality after
   HS-03.
3. Confirm `set_field_microclimate` with `hailRiskMultiplier: 0` no longer
   removes damage after HS-02.
