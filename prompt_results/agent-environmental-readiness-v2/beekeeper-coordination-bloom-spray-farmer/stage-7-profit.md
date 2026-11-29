# Stage 7 — Profit (beekeeper-coordination-bloom-spray farmer)

**Purpose.** Does a fixed-seed 365-day year reward coordinating with sprayers and punish careless bloom spraying, or is coordination cosmetic?

## What works

A paired priced counterfactual is committed: `lotLens('beekeeper-coordination-bloom-spray-farmer','honey lot grade',{100000,A},{25000,processing},['coordinated','sprayed'])` (`lifecycle-drivers-environmental.ts:883-889`). `committed-artifact`. Coordination is not cosmetic: it removes a 12-point standing hit and a 25% fee dock and prevents a 5-point colony health loss; these post to complaints, settlement cash and honey value. Baseline seeds 1–3 are `profitable:false` in `docs/reference/scripted-year-baseline.json` (benchmark-wide property).

## What is broken / missing

No new profit finding. The lens is a priced proxy over a honey lot seam, and F36-02/F36-03 mean the physical hazard and its yield dose are less graded than the lens implies.

## How to fix

After F36-02/F36-03 land, drive the careful/control arms through an actual bloom spray plus `notify_pollinators` decision, publishing NAV/standing/fee deltas from the real settlement.
