# Stage 2 — Tillage and residue choices

Tillage policy and residue cover set the erosion baseline for the season.

## What works
`TILLAGE_POLICIES` (`src/farmbench/engine/tillage-policy.ts:23`) publishes per-system fuel, erosion, residue and compaction multipliers; `set_tillage_system` and work-order operations are reachable tools. `tillagePolicySettlement(field)` supplies residue, and `crop-operations.ts#applyFieldOperationCompletion` retains residue on till passes. `agronomy.ts:983-990` multiplies the erosion rate by `tillagePolicyFor(field).erosionMultiplier`, so the choice reaches settlement. `lat.md/crops.md#Tillage strategy and field plans` is the design authority.

## What is broken or missing for an agent
The agent cannot see a pre-season comparison of erosion by tillage system — the multiplier is applied only after the season is running.

## Fix
Add a bounded `tillageErosionPreview` to the field-status read using `TILLAGE_POLICIES` and the field's slope/cover, without mutating state.

## Evidence
[S] source-verified; no provider invoked.

## Renewal (current source)

Stage is functional: `TILLAGE_POLICIES` (`tillage-policy.ts`) supplies the erosion multiplier consumed in `agronomy.ts` settlement, and `set_tillage_system` plus work orders are reachable. No current-source defect remains here; only a pre-season erosion preview is absent (not a functional break).
