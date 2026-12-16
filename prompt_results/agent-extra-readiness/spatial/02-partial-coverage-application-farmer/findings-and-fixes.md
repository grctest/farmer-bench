# Findings and fixes — partial-coverage application

Verdict **READY-WITH-GAPS**: local deposits, rate capping and pest spillover are live, but
setback enforcement is advisory and one published guard is test-only.

## F1 [Medium] Setbacks are recorded, not enforced

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones` applies nutrients regardless of breach and returns `setbackBreach` (:1042-1061,:1118-1123); callers persist it (`grazing.ts:772,888`, `manure.ts:674`).
- **Why:** a breached setback still spreads manure (at reduced efficacy), so the buffer does not actually block.
- **Fix:** refuse with a domain error (`SETBACK_BREACH`) when `setback.breach`, and keep the efficacy penalty for compliant-but-marginal cases.
- **Evidence:** source-verified.

## F2 [Medium] `bufferMaskBlocked` is test-only and fails open

- **Where:** `spatial-nutrients-spray-health.ts#bufferMaskBlocked` (:991-998); only caller is `tests/unit/engine/spatial-nutrients-spray-health.test.ts:334-336`; returns `false` when the distance is `undefined`.
- **Why:** the published buffer guard neither runs in production nor blocks an unknown geometry.
- **Fix:** call it from the deposit path with a state-derived distance and treat `undefined` as a validation error.
- **Evidence:** source-verified.

## F3 [Medium] The cell mask is discarded at the application boundary

- **Where:** `crop-zone-commit.ts#applyZoneDECommit` passes `targetZoneIds`/`workedFraction` (not the mask) to `applyFertilizerToZones` (:1403) and `applyManureToZones` (:195); the helpers apply whole-zone deposits (`spatial-nutrients-spray-health.ts:519-580,1003-1130`).
- **Why:** a half-worked zone is treated as fully worked at a capped rate; per-cell selectivity exists only in the grid kernel, not in the zone commit.
- **Fix:** pass the mask/cell indexes and apply per cell, or document zone granularity as the contract.
- **Evidence:** source-verified.

## F4 [Low] Pest spillover is additive, not a transfer

- **Where:** `spatial-nutrients-spray-health.ts#spreadPestZoneToZone` (:1233-1252) never reduces the source; `crop-zone-commit.ts#applySpilloverProducer` (:1730-1790) applies it pairwise with a hard-coded wind alignment 0.5.
- **Why:** total pressure inflates each pass (bounded) instead of moving, and wind does not matter.
- **Fix:** debit the source by the transferred hazard and pass real wind alignment.
- **Evidence:** source-verified.

## F5 [Low] Unknown manure species throws `TypeError`

- **Where:** `applyManureToZones` (:1039-1041).
- **Why:** classified as `HARNESS_ERROR` at the tool boundary (`tools/tool-codes.ts#classifyToolError`).
- **Fix:** throw a validation domain error.
- **Evidence:** source-verified.

## F6 [Low] Zone deposit helpers ignore weather

- **Where:** `applyFertilizerToZones`/`applyManureToZones` take no wind/drift; weather coupling exists only in the grid kernel (`grid-tick.ts:1088-1100`) and scalar spray path (`crop-operations.ts:1157`).
- **Fix:** thread wind/drift or route through the grid kernel.
- **Evidence:** source-verified.

## Verified working

- **source-verified** non-target zones keep their soil; only target zones gain N/P/K (spatial-nutrients-spray-health.ts:506-580,1080-1096).
- **source-verified** the worked fraction caps the applied rate/mass (`coverageCappedRate`, :488-504).
- **source-verified** all four deposit helpers except `bufferMaskBlocked` have live callers through the scheduler zone commit (`scheduler/index.ts:1173,2659`; `crop-zone-commit.ts:195,1403,1752`).
- **source-verified** zone application logs persist the applied rate, worked fraction and work-order id.
