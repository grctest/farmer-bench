# Stage 7 — Profit (weather–fly–lameness)

## Intent

A fixed-seed 365-day year should reward shearing/hygiene and punish fly/lameness through health and condition loss, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:838-843` declares the `weather-fly-lameness-farmer` lens with arms `['fly-controlled', 'lame']`, priced seam `herd health + value`, metric `nav`. `source-verified`.
- The lens id is present in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- The harness requires a strictly positive careful-minus-control delta and falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works for the paired lens, but the in-run loop has the F1/F3 defects above**: the "lame" arm is realised through a state transform, so it does not depend on the broken `else if (sheepFlySeason)` branch. An agent actually playing the season can still escape penalties by taking a footbath (F1) and cannot see lameness coming (F4). The paired lens proves the *seam is priceable*, not that every mitigation path is safe.
