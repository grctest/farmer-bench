# Stage 7 — Profit (seasonal predation)

## Intent

A fixed-seed year should reward guarding and hygiene and punish exposure through losses, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:844` declares `seasonal-predation-farmer` (careful/control arms over `herd health + value`). `source-verified`.
- The lens id appears in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- Lenses require a strictly positive careful-minus-control delta; seed falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works** for the priced lens. The in-run gaps (F2/F3/F4/F5) are discovery and attribution issues rather than a missing mechanic: kills are live and the paired lens proves the seam is priceable.
