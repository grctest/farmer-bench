# Stage 6 — Consequence

**Verdict: Functional but immaterial.**

## Design intent

`lat.md/community-welfare.md` expects complaints to feed back into future operations.

## Traced caller chain

`applySprayDriftComplaints` (`crop-interventions.ts:242`) → standing → `0.95 + standing/1000` multiplier.

## What works (evidence)

- [source-verified] Complaints really change standing (`crop-interventions.ts:327`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] Standing absent from `FieldObservation`; penalty too small to make drift rationally avoidable.

## How to fix

- Publish standing and calibrate a material fine/complaint count.
