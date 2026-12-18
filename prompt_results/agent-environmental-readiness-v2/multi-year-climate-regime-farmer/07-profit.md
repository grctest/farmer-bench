# Stage 7 - Profit

## Assessment

- A regime shifts rain, temperature, solar, wind, wet-day frequency and GDD for
  the whole year (stages 2-6, source-verified), so crop choice, planting date,
  insurance and water decisions genuinely have different expected value per
  regime. The mechanic is consequential for one season.
- The agent's edge is *anticipating* the regime. It currently sees this year's
  label and multipliers only: the sequence generator is unexposed, whiplash is
  incomplete, and nothing projects a regime-adjusted crop expectation. Within a
  365-day season there is also no next regime to anticipate (H2).
- No fixed-seed 365-day run was executed in this audit. The committed reference
  baseline is unprofitable for all three seeds and harvests no crop lots
  (`docs/reference/scripted-year-baseline.json`: profit -23.0M, -27.5M and -16.6M
  cents; `harvestedCropLots: 0`) - **committed-artifact**. The baseline does not
  establish that a regime-aware operation can profit.
- The persona's committed counterfactual is not regime evidence: the
  `multi-year-climate-regime-farmer` lens patches crop yield 170 vs 60 on a
  field (`src/farmbench/runner/lifecycle-drivers-environmental.ts:880-883`,
  `cropLens` 529-543) and never reads or writes `state.climate`. It reports
  `deltaCents: 1760000, pass: true` without a `proxy` flag in
  `docs/reference/scripted-year-baseline.json`.

## Assessment of the edge

Regime effects are live and priced for one year, but persistence is untestable
in a scored season and the persona cannot see or act on the multi-year
baseline. An outlook tool, a regime-aware forecast, and a regime-driven lens
would be needed before the persona's edge is demonstrated.
