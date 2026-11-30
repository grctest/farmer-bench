# Stage 5 — Mass-balance reconciliation

Applied N minus uptake, export and losses must reconcile with the measured pool.

## What works
`nutrientMassBalance` (`soil.ts:903-967`) computes residuals for N/P/K including active-organic N, and `assertNutrientMassBalance` (`:1004-1018`) now fails closed inside `updateSoilWithFlux` (`:602`) at 1e-6 tolerance. This resolves the former "no production caller" finding.

## What is broken or missing for an agent
`NitrogenProcessLedger` and `accumulateNitrogenProcessFlux` (`soil.ts:970-998`) have no production caller, so season-to-date mineralized/denitrified/leached totals are neither persisted nor published; `get_nitrogen_balance` is a snapshot. Wet-spring retention is stored on the work order (`registry-work-orders.ts:1297`) but never passed to `fertilizerNutrientApplication` (`crop-operations.ts:261-265`).

## Fix
Accumulate the ledger in the nightly write-back, expose it in the read tool, and pass the retention factor as the fourth fertilizer argument (`findings-and-fixes.md#F1,F2`).

## Evidence
[S] source-verified. `lat.md/crops.md#Soil` names `nutrientMassBalance` as the reconciliation authority.

## Renewal (current source)

Stage is partly functional: `assertNutrientMassBalance` now fails closed inside `updateSoilWithFlux` (`soil.ts:602`) and retention is passed at completion (`crop-operations.ts:261-276`), but `accumulateNitrogenProcessFlux`/`NitrogenProcessLedger` (`soil.ts:996-1019`) still have no production caller (finding F1). Season-to-date totals remain unpublished.
