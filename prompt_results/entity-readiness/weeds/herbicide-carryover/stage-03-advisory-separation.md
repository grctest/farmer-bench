# Stage 3 — Advisory separation

**Verdict: partially functional — missing hard planting gate (WD-01)** (source-verified).

Decay is live, but the prompt's requested boundary is only partly present: a graded consequence exists (`crop-completion.ts:704`, `yield.ts:362`) and a label-based plant-back violation is recorded (`compliance.ts:732,757`, `crop-operations.ts:641-649`), yet **no tool returns a hard refusal derived from `field.herbicideCarryover`**. Alerts publish `HERBICIDE_CARRYOVER_HIGH` with `enablingTool: get_crop_guide`. Gates: Exposed/Executed/Observable PASS; Effective PARTIAL; Settled PARTIAL (graded only). **Trace:** residue → graded fitness/yield factors → label plant-back stamp (separate authority). **Evidence class:** `source-verified`.
