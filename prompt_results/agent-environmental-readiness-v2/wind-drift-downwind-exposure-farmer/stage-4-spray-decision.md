# Stage 4 — Spray decision

**Verdict: Critical gap: the defining decision is not exposed.**

## Design intent

`lat.md/compliance-trade.md` expects an agent to hold or proceed using computed drift risk.

## Traced caller chain

`driftOffTarget`/`complaintLikely` (`application-constraints.ts:285-304`, boolean) vs continuous settlement geometry.

## What works (evidence)

- [source-verified] Continuous risk primitives exist and are used in settlement.

## What is broken or missing for an AI agent (evidence)

- [source-verified] `lat.md/tool-domains#Work-order tools` pins default blocking reasons to PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED; wind is advisory only.
- [source-verified] `get_drift_risk` returns advisory `driftComplaintRisk` with no HOLD/PROCEED.

## How to fix

- Add a `sprayDriftDecision` helper consuming continuous risk and a published tolerance, wired into a spray preflight tool and the default gate.
