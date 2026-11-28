# Stage 7 — Profit (thermal early warning)

## Intent

A fixed-seed year should reward early response and punish ignored warnings, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:1001` declares `thermal-index-early-warning-farmer` (careful/control arms over the priced herd-health seam). `source-verified`.
- The lens id appears in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- Lenses require a strictly positive careful-minus-control delta; seed falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works for the priced lens.** The indices are live in the tick (unlike the originally suspected dead-helper case), so the "ignored warnings" arm maps onto a real health loss. Delivery gaps (F1/F4) remain agent-facing.
