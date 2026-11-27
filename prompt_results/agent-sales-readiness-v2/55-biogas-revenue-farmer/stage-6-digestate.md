# Stage 6 — Digestate

Digestate application is now a bounded, idempotent, real soil mutation that consumes an inventory lot — a decisive fix over v1's unbounded nutrient mint. It still requires a prior `settle_biogas_revenue` call to create the lot, and no runtime scenario exercises it.

## What works

- `applyDigestate` (`src/farmbench/engine/diversified-enterprises.ts:1012-1122`) rejects when no digester exists (`PRECONDITION_FAILED` with `enablingTool: 'build_digester'`, `:1018-1024`), when the field is an energy site (`:1028-1030`), on a repeated same year/day (`ALREADY_APPLIED`, `:1031-1045`) and when no digestate lot has positive quantity (`NO_DIGESTATE_INPUT` with `enablingTool: 'settle_biogas_revenue'`, `:1046-1056`). [[lat.md/tool-domains#Result codes]]
- Applied kg is `min(lot.quantity, max(1, round(field.acres)))` (`:1057-1060`) and is consumed from inventory (`:1065-1069`); consumed value is posted `fertilizer` debit / `inventory` credit (`:1070-1089`).
- Soil effect is real: `nitrogenKgHa = max(1, round(appliedKg × 0.075))` via `applyNutrients`, residue += `round(appliedKg × 0.25)`, and `lastDigestateDay`/`lastDigestateYearIndex` are written (`:1090-1098,1092-1110`).
- Result data echoes applied kg, consumed value, N and stamps (`:1112-1120`), and tests cover the accept/reject/soil paths (`tests/unit/engine/diversified-enterprises.test.ts`, `p0-energy-ecosystem-integrity.test.ts`). [[lat.md/environmental-systems#Manure storage and valorization]]

## What is broken or missing for an AI agent

- The digestate lot is minted only by `settle_biogas_revenue`, so an agent that builds mid-season must settle before applying; the rejection names the enabling tool, but no observation shows lot quantity.
- The per-application N rate is an arbitrary 0.075 kg/kg with no nutrient-analysis catalog basis, and the annual cap is implicit in the single season's lot quantity rather than a published digester capacity.
- **F-04:** no driver calls `apply_digestate`, so no committed artifact shows soil N or residue moving in a season.

## How to fix

1. Surface digestate lot quantity/value in `get_enterprise_status` and observation.
2. Publish the N content and an annual per-digester cap from a catalog/calibration source.
3. Add an `apply_digestate` step to the biogas driver and record soil-N/residue deltas in the baseline.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:1012-1122`; `src/farmbench/engine/soil.ts#applyNutrients`; `tests/unit/engine/diversified-enterprises.test.ts`; [[lat.md/environmental-systems#Manure storage and valorization]] Probe unavailable (EIO), see F-10.
