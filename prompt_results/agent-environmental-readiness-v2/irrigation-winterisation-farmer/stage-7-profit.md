# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward timely close-out and punish neglect?

## Design intent

`lat.md/validity.md` / `lat.md/agent-readiness.md` define priced counterfactual evidence for a stewardship seam.

## What works (source-verified + committed-artifact)

- Inside a run, the burst cost and outage are settled (stages 4-6), so cash and NAV respond to neglect. `lat.md/agent-readiness.md:89` now reports all seeds unprofitable with the baseline JSON, so the prior stale-profitability claim is resolved.

## What is broken / missing for an AI agent

- **Medium finding:** `runner/lifecycle-drivers-environmental.ts:983-987` registers `irrigation-winterisation-farmer` as a `soilLens` on `soil.waterMm + N`. It never calls `winterise_irrigation`, never forces a cold snap and never reads the 65,000-cent burst cost, so the shipped careful/control evidence does not price winterisation.

## How to fix

Register a priced lens: careful arm winterises before day 280; neglect arm misses the deadline and takes a fixed-seed cold-snap Night; compare `nav`/`cash`. Keep the soil proxy as secondary evidence only.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Inside a run, the burst cost and outage are settled (stages 4-6), so cash and NAV respond to neglect. `lat.md/agent-readiness.md:89` now reports all seeds unprofitable with the baseline JSON, so the prior stale-profitability claim is resolved. Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
