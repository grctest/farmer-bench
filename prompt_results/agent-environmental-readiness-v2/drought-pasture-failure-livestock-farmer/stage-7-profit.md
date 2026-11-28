# Stage 7 — Profit (drought–pasture failure)

## Intent

A fixed-seed 365-day year should reward drought preparation and aid and punish neglect through mortality, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:831-837` declares `drought-pasture-failure-livestock-farmer` with arms `['watered', 'pasture-failed']`, priced seam `herd health + value`, metric `nav`. `source-verified`.
- The lens id appears in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- The harness requires a strictly positive careful-minus-control delta; seed falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works.** The paired lens proves the drought seam is priceable. In-run observability gaps (F1/F2) still hamper an agent that must react to a live declaration without the lens's state transform.
