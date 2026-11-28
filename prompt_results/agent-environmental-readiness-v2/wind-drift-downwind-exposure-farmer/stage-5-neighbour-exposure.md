# Stage 5 — Neighbour exposure

**Verdict: Signal live, consequence weak.**

## Design intent

`lat.md/community-welfare.md` expects downwind distance/direction to drive exposure and complaint risk.

## Traced caller chain

`driftComplaintRisk` (`community.ts:571-609`) → `recordNeighbourComplaint` → standing.

## What works (evidence)

- [source-verified] Risk is continuous in wind/distance/bearing.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Complaint docks 12 standing and the multiplier moves ≤0.012; no standing in observation.

## How to fix

- Publish standing and add a calibrated fine/complaint count with a paired counterfactual.
