# Stage 5 — Neighbour exposure

## What the agent needs

Downwind distance and bearing must drive a continuous neighbour exposure and complaint-risk signal.

## What works

- `driftComplaintRisk` (`community.ts:571-609`) is continuous in wind (`windMs/5`), distance (`1/(1+d²)`), sensitivity and downwind bearing alignment (`cos`), capped at 0.9. [runtime-probed] downwind 0.437 vs calm 0.215 for the same neighbour. [source-verified]
- `get_drift_risk` publishes the risk plus neighbour rows with standing/complaints. [source-verified]
- Docs: `lat.md/community-welfare.md#Community and welfare#Community standing`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- The risk is continuous and observed, but W-04 (centroid seam) means deposition source and neighbour geometry need not agree, and W-05 hides the underlying setback/deposition factors. [source-verified]

## How to fix

Share one centroid; publish computed factors beside the risk.

## Renewal (current source)

Stage is functionally live: `driftComplaintRisk` (`community.ts:571-609`) is continuous in wind, distance and bearing and published by `get_drift_risk`. The residual is the split centroid (F3) and hidden setback/deposition factors, not the risk math.
