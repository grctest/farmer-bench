# Stage 7 — Profit (bee foraging weather)

## Intent

A fixed-seed year should reward placing hives and timing harvest to flyable weather and punish ignoring rain/wind, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:872-879` declares `bee-foraging-weather-farmer` with arms `['foraging', 'confined']`, priced seam `honey lot value`, metric `nav`. `source-verified`.
- The lens id appears in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- Lenses require a strictly positive careful-minus-control delta; seed falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works** for the priced lens. Weather gating is live in the daily mutation, so the paired comparison reflects a real mechanic rather than a proxy.
