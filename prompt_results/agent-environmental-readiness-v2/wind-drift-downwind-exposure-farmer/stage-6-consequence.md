# Stage 6 — Consequence

## What the agent needs

Complaints must actually mutate community standing and feed back into future operations.

## What works

- `recordNeighbourComplaint` (`community.ts:516-533`) docks 12 standing (or `complaintStandingDelta(kind, magnitude)`), increments the complaint count and adjusts reputation (`applyCounterpartyStandingDelta`). [source-verified]
- `applySprayDriftComplaints` posts a `SPRAY_DRIFT_COMPLAINT` notice with `enablingTool: respond_to_complaint` (`crop-interventions.ts:325-334`). [source-verified]
- Docs: `lat.md/community-welfare.md#Community and welfare#Community standing`, `lat.md/compliance-trade.md#Compliance and trade integrity#Certifications`. [source-verified]

## What is broken or missing

- **W-07 (Medium):** the consequence is small — a −12 standing delta and a bounded terms multiplier (`0.9 + standing/1000`), and neighbour standing is absent from `FieldObservation`. [source-verified] Drift is rationally ignorable for a profit-maximising agent.

## How to fix

Publish neighbour standing in observation and add a calibrated fine/complaint-count consequence with a paired counterfactual.

## Renewal (current source)

Stage is functional but weak: `recordNeighbourComplaint` (`community.ts:516-533`) docks standing and `applySprayDriftComplaints` posts a notice with `enablingTool: 'respond_to_complaint'` (`crop-interventions.ts:325-334`). The −12 delta is too small to deter a profit-maximiser and neighbour standing is not observed (F4).
