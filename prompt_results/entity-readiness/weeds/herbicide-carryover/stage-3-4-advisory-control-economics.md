# Stages 3–4: Advisory separation, control decision and economics

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 3 — Advisory separation / planting-decision boundary

The prompt asks us to confirm that "no planting-decision gate consumes the
residue" and to report that as the gap. **Current source contradicts that
premise**: a real plant-back gate exists.

- `plant_field` computes `requiredDays = carryoverPlantBackDays(field.herbicideCarryover)`
  and, when the last completed spray is too recent, returns
  `PRECONDITION_FAILED` with `code: 'PLANT_BACK_RESIDUE'`, `requiredDays`,
  `elapsedDays`, `carryover` and `enablingTool: 'wait'`
  (`src/farmbench/tools/registry/field-work.ts:302-343`).
- The days are `round(clamp01(carryover) * CARRYOVER_PLANT_BACK_DAYS_PER_UNIT)`
  with `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30`
  (`src/farmbench/engine/application-constraints.ts:428-445`).
- The gate is described in the public tool text
  (`field-work.ts:278`: "Residual herbicide carryover enforces a plant-back wait
  after the last spray; mechanical weeding does not restart it.").

So decay is live **and** the residue gates a planting decision. This stage is
**fully functional** for the plant-back boundary. Two residual gaps are recorded:
the flat 30-days-per-unit rate is not crop-specific and the `get_crop_guide`
enabling tool named by the alert does not read carryover (HC-01, Medium); small
residues round down to zero days (HC-04, Low).

## Stage 4 — Control decision and economics

`weedToolDecision` (`application-constraints.ts:911-966`) and
`WEED_TOOL_ECONOMICS` (`:1620-1630`) are the same shared ladder audited for the
seedbank entity. The decision has live callers
(`crop-operations.ts:1616`, `spatial-nutrients-spray-health.ts:757`); the economics
are charged through `weedPassChargeCents` → `weedCompletionCharges`
(`agronomy.ts:770-812`) and settled once at Night (`agronomy.ts:2156-2169`).

Species-level treatment pricing exists: `weedSpeciesTreatmentChargeCents`
(`src/farmbench/engine/pests.ts:295-302`) delegates to
`pestTreatmentChargeCents` and is used by `weedCompletionCharges` when a settled
pest profile is present (`agronomy.ts:794-808`). `weedChargeMemo`
(`application-constraints.ts:1600-1602`) provides the traceable charge memo.

Carryover-specific gap: the cost of carryover is not priced into the spray
decision; a herbicide pass charges the ladder cost but the future plant-back delay
and yield drag are consequences, not priced alternatives. This is economic
incompleteness, not a broken loop.

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Plant-back gate | `field-work.ts:302-343` | source-verified |
| Days per unit | `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30` (`application-constraints.ts:428`) | source-verified |
| Helper | `carryoverPlantBackDays`/`carryoverPlantBackMet` (`:430-445`) | source-verified |
| Ladder | `weedToolDecision` (`:911-966`), `WEED_TOOL_ECONOMICS` (`:1620-1630`) | source-verified |
| Charge | `weedCompletionCharges` (`agronomy.ts:770-812`) | source-verified |
| Species price | `weedSpeciesTreatmentChargeCents` (`pests.ts:295-302`) | source-verified |
| Charge memo | `weedChargeMemo` (`application-constraints.ts:1600-1602`) | source-verified |
