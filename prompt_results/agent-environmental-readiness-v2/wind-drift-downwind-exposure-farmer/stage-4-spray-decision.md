# Stage 4 — Spray decision

**Verdict: No continuous hold-or-proceed gate under the default policy.** The binary label gate and the continuous drift geometry are separate; wind/drift are hard blockers only in strict mode.

## Design intent

`lat.md/tool-domains#Work-order tools` states the default refusing set is `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`; strict mode adds wind, drift, rainfast, inversion and pollinator rules, while default books a violation plus a priced warning. The persona wants to hold or proceed on a computed drift risk.

## Traced caller chain

`createSprayWorkOrder` → `work-order-label-checks.ts#applySprayLabelChecks` (`lat.md/tool-domains#Work-order tools`) → `checkApplicationLabel`/`driftOffTarget` (`application-constraints.ts:285-291`) → default: violation + warning; strict: `LABEL_VIOLATION` refusal.

## What works (source-verified)

- `driftOffTarget(windMph, windTowardSensitive)` refuses only when a moderate wind blows toward a flagged sensitive target (`application-constraints.ts:285-291`), so a direction-aware gate exists in strict mode.
- A dry-run wrapper exists for mutation tools (`lat.md/tool-domains#Dry run`, `tools/dry-run.ts#withDryRun`), so an agent can preview a spray plan.

## What is broken / missing for an AI agent (source-verified)

- `get_drift_risk` returns `driftComplaintRisk` but no threshold decision; no tool compares it to a risk tolerance and returns `HOLD`/`PROCEED` with a reason. The default policy will let a high-risk spray proceed with a warning, so drift exposure is an externality the agent absorbs rather than a gate it can act on.
- `driftOffTarget` and `complaintLikely` take a caller-supplied boolean `windTowardSensitive` (`application-constraints.ts:287,296`), not the seeded wind direction and neighbour bearings that `driftComplaintRisk` uses; the decision gate and the settlement consequence can disagree.
- `DRIFT_MIN_WIND_MPH = 5` mph vs the geometry's 5 m/s knee (Stage 2) creates a boundary mismatch.

## How to fix

Add a `sprayDriftDecision` helper that consumes `get_drift_risk`'s continuous output plus a published tolerance and returns `HOLD`/`PROCEED`, wired into a spray preflight tool and the default label gate. Derive `windTowardSensitive` from geometry instead of a caller flag, and unify the wind threshold units.
