# Stage 3 — Advisory separation

**Verdict: partially functional — missing hard planting gate (WD-01)** (source-verified).

Decay is live, but the prompt's requested boundary is only partly present: a graded consequence exists (`crop-completion.ts:704`, `yield.ts:362`) and a label-based plant-back violation is recorded (`compliance.ts:732,757`, `crop-operations.ts:641-649`), yet **no tool returns a hard refusal derived from `field.herbicideCarryover`**. Alerts publish `HERBICIDE_CARRYOVER_HIGH` with `enablingTool: get_crop_guide`. Gates: Exposed/Executed/Observable PASS; Effective PARTIAL; Settled PARTIAL (graded only). **Trace:** residue → graded fitness/yield factors → label plant-back stamp (separate authority). **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT`, `PLANT_BACK_RESIDUE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
