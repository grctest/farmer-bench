# Stage 7 — Profit (bloom calendar)

## Intent

A fixed-seed year should reward aligning hives to bloom windows and punish mowing blooming nectar, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:1033-1037` declares `bloom-calendar-farmer` with arms `['in-bloom-window', 'missed-bloom']`, priced seam `growing crops yield`, metric `nav`. `source-verified`.
- The lens id appears in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- Lenses require a strictly positive careful-minus-control delta; seed falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works for the priced lens.** The bloom seam is live in the daily honey mutation. The F1 reachability gap means an agent cannot actually perform the "mow a blooming crop" arm through the public tool even though the lens can price it via a state transform.
