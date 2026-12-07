# Verification - nutritionist

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS.nutritionist` (12,000c, 2 days, 0.82, 0.10, conflict true); `applyNutritionistAdvice` at line 776; shared caps, brief rules, staleness, second opinion and enabling-tool helpers.
- `src/farmbench/tools/registry/consultation.ts`: single `manage_consultation` entry.

## Not verified

- The exact ration delta `applyNutritionistAdvice` produces and whether it is bounded by the same ration authority.
- Any economic outcome (no probe).
