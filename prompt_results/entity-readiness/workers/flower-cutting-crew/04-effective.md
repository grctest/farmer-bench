# Gate: Effective

**Verdict: Partially effective.**

Effective (real state effects):
- Cut hours reach `worker.payAccruedCents`, `worker.fatigue` (duplicated — FCC-10).
- `cut_gloves` gates the cut and `flowerCutPPEStocked` is a real refusal.
- Cooler gate (`COOLING_REQUIRED`) and cooler capacity gate block holding.
- Skill/grade and bunch quantity derive from persisted stand state
  (`evaluateFlowerQuality`, `harvestQualityOverlay`).

Not effective / dead variable:
- Cutter skill never changes the bunch value: `applyFlowerHarvestCompletion`
  uses `base_price × quality.valueFactor × flowerCutHoursValueFactor`, never
  `workerSkillFactor` (FCC-02).
- No heat/injury consequence at the cut (FCC-04).
- `flower_cutter` specialty cannot change anything because it cannot qualify
  the operation (FCC-01).

Evidence: source-verified.

