# 60 Findings and fixes

Proposals only; regressions proposed, not run. Prompt-note C-60-1 is addressed first for the record.

## G60-0 (resolved in source, was Critical) — companion termination unreachable
Current source: `tools/registry/intercropping.ts:97-125` proceeds directly when an active companion exists; `createTerminateWorkOrder` refusal (`NO_CROP`) no longer gates the companion seam. No fix needed for that path; residual branch defects are G60-2/G60-3. Regression to lock it in: (+) companion-only field, age≥30, `terminate_intercrop` → OK, soil N += profile credit once. (−) age 10 → `PRECONDITION_FAILED`, soil unchanged.

## G60-1 High — graze manure derived from requested, not consumed, head-days (unit mint)
Evidence: `engine/intercropping.ts:337-360,377-402`. Soil N and herd manure scale with `head×days` even when forage take is capped at the 800 kg/ha floor; herd leg also multiplies total kg by hectares.
Fix: derive manure from consumed: `manureKgTotal = consumedKgHa × areaHa × MANURE_RATIO` (define ratio from 12 kg/head-day ÷ 25 kg forage/head-day ≈ 0.48 of consumed), soil N += `manureKgTotal×0.02/areaHa`, herd `manureKg += manureKgTotal` (no ×ha). Rename the variable off `KgHa` until it is per-ha.
+/−: (+) herd eats exactly floor-capped take → manure/soil-N match consumed. (−) 10× oversized head-days → same manure as capped take; no extra soil N.

## G60-2 Medium — bound-order branch of `terminate_intercrop` returns `UNKNOWN_FIELD` for cover_mix stands
Evidence: registry :103-125 + `terminateIntercrop:434-436` (no seam → UNKNOWN_FIELD even with bound order).
Fix: when `boundTerminate` exists but no companion seam, delegate to the work-order completion semantics (or refuse with `code:'NO_COMPANION'` + enabling `terminate_crop`); never UNKNOWN_FIELD for a known field.
+/−: (+) cover_mix stand + bound order → terminates via order path once. (−) bare field, no order → `ENABLING_TOOL_REQUIRED` naming `terminate_crop`.

## G60-3 Medium — double N/residue credit when cover_mix stand and companion coexist
Evidence: `crop-operations.ts:1530-1548` banks catalog cover credit in `applyCoverTermination`, then calls `terminateIntercrop` banking profile credit + 0.6×biomass residue again.
Fix: in that completion branch, if `applyCoverTermination` already credited this field-year, skip the profile N (keep seam stamp only) or stamp both credits with one combined authority (`coverCropNitrogenCredit` on total biomass).
+/−: (+) both seams, one terminate order → soil N += one credit. (−) companion-only via work order → profile credit once.

## G60-4 Medium — graze labor priced per kg/ha, independent of acres
Evidence: `intercropping.ts:345` `round(consumedKgHa × 0.4)`¢; 1 ac and 100 ac fields cost the same for the same per-ha take.
Fix: `costCents = round(consumedKgHa × areaHa × 0.4)` (per total kg), aligned with feed credit basis.
+/−: (+) 100 ac graze costs 100× the 1 ac graze at same take/ha. (−) insufficient cash → refusal before forage/herd mutation.

## G60-5 Medium — flat termination N regardless of remaining biomass
Evidence: `terminateIntercrop:449-461` credits full profile N even after grazing to the 800 floor; residue uses remaining biomass (asymmetric).
Fix: scale credit: `nitrogenKgHa = profile.nitrogenCreditKgHa × min(1, biomassKgHa / profile.forageKgHa)` (mirror cover_mix biomassFraction in `crop-operations.ts:1396`).
+/−: (+) ungrazed rye → 25 kg/ha. (−) grazed to floor → proportionally less, disclosed in result data.

## G60-6 Medium — cereal-rye immobilization penalty never reaches settlement
Evidence: penalty only in `nutrient-recommendations.ts:629` advisory; `terminateIntercrop` banks +25 kg/ha immediately.
Fix: when a crop is planted within 10 d of rye termination, deduct the penalty in `applyCropNutrientUptake` path via a dated termination stamp (reuse `terminatedYearIndex/Day`), or stamp the credit as slow-release. Keep advisory and settlement numbers identical.
+/−: (+) plant 5 d after rye term → first-period uptake reduced by penalty. (−) plant 30 d after → no deduction.

## G60-7 Low — dead pasture helpers; status alerts count-only (L-60-1r)
Evidence: `housing-grazing.ts:3-8` header admits no callers for `pastureGrowthKgHa/stockingDensityAuHa/overstocking*`; `get_intercrop_status` returns `alerts: count`.
Fix: delete or wire the helpers (wire = call from livestock tick pasture intake); publish alert objects (id/message/enablingTool) in status.
+/−: (+) status with graze-floor field → alert object naming `get_intercrop_status`. (−) no companions → empty alerts array, unchanged fields list.
