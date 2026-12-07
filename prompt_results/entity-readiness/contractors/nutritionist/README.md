# Nutritionist (`nutritionist`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-12-nutritionist.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.nutritionist = { label: 'Nutritionist', costCents: 12_000, lagDays: 2, accuracy: 0.82, bias: 0.10, conflict: true }` (`src/farmbench/engine/consultation.ts`) - matches the prompt.

The nutritionist is the one specialist with an explicit advice-application helper: `applyNutritionistAdvice` (`src/farmbench/engine/consultation.ts:776`), so its advice is not only prose.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 12,000c, 2-day reply |
| 3 | Accuracy/bias/conflict | Fully functional | 0.82 / 0.10 / conflict true |
| 4 | Topic scope | Fully functional | `nutrition` topic |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules |
| 6 | Advice applied | Fully functional | `applyNutritionistAdvice` (776) mutates the herd/ration recommendation |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` |
| 8 | Profit/invariants | Not established | 12,000c vs improved FCR needs a run |

## Findings

No material finding.
Method: [verification.md](verification.md).
