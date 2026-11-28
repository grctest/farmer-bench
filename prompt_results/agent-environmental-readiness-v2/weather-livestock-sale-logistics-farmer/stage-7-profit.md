# Stage 7 — Profit (weather–livestock sale logistics)

## Intent

A fixed-seed year should reward timing sales around weather and punish missed pickups through discounts, with a committed paired comparison.

## Verified implementation

- `lifecycle-drivers-environmental.ts:994-1000` declares `weather-livestock-sale-logistics-farmer` (careful/control arms over the sale seam). `source-verified`.
- The lens id appears in `docs/reference/scripted-year-baseline.json`. `committed-artifact`.
- Lenses require a strictly positive careful-minus-control NAV or cash delta; seed falls back to seed 3 because all three published attempts are unprofitable (`lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence`). `committed-artifact`.

## Verdict

**Works** for the priced lens. The in-run observability inconsistency (F1) and lack of pre-emptive rescheduling (F2) remain agent-facing frictions that the state-transform lens does not exercise.
