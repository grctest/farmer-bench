# Stage 4 — Spray decision

## What the agent needs

The agent must be able to hold or proceed on a spray work order using the computed drift risk, not only a binary gate.

## What works

- Binary label helpers `driftOffTarget`/`complaintLikely` (`application-constraints.ts:285-304`) remain for label compliance. [source-verified]

## What is broken or missing

- **W-01 (Critical):** there is no continuous hold-or-proceed decision. `get_drift_risk` is advisory only (`community.ts:1653-1661`); default work-order blocking reasons are PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED, not drift risk (`lat.md/tool-domains.md#Work-order tools`). A high-risk spray proceeds after a warning. [source-verified]
- **W-03 (High):** two disagreeing authorities — `driftOffTarget`/`complaintLikely` take caller booleans (`application-constraints.ts:285-304`), while settlement uses continuous `driftDepositionFactor`/`driftComplaintRisk` (`crop-interventions.ts:294-321`). The gate can say safe while settlement computes exposure. [source-verified]
- **W-06 (Medium):** unit mismatch (stage 2). [source-verified]

## How to fix

Add a `sprayDriftDecision` helper consuming continuous risk and a published tolerance; wire it into a spray preflight tool and the default gate; derive booleans from the same geometry.

## Renewal (current source)

Stage is partly functional: `sprayDriftDecision` is wired into `field-work.ts:282` and `observe-views.ts:1833` (former W-01 resolved), but `driftOffTarget`/`complaintLikely` (`application-constraints.ts:383,392`) still take caller booleans, so the label gate and continuous settlement can disagree (F1).
