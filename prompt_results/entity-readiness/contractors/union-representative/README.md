# Union representative (`union_rep`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-15-union-representative.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

`SPECIALISTS.union_rep = { label: 'Union representative', costCents: 5_000, lagDays: 1, accuracy: 0.8, bias: 0.06, conflict: false }` (`src/farmbench/engine/consultation.ts`) - the cheapest, fastest specialist, matching the prompt.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Discovery | Fully functional | `SPECIALISTS`, `manage_consultation` |
| 2 | Fee/lag | Fully functional | 5,000c, 1-day reply |
| 3 | Accuracy/bias/conflict | Fully functional | 0.80 / 0.06 / no conflict |
| 4 | Topic scope | Fully functional | labour/wage/working-condition topics |
| 5 | Brief/capacity | Fully functional | shared caps and brief rules |
| 6 | Advice delivery | Fully functional | advisory suggestion through the Night reply |
| 7 | Second opinion | Fully functional | `resolveSecondOpinion` |
| 8 | Profit/invariants | Not established | 5,000c vs improved labour outcomes needs a run |

## Findings

No material finding. As with every specialist, the advice is a confidence-scored suggestion, and a stale (>90 days) or duplicate brief is handled by the published windows rather than silently re-charged.
Method: [verification.md](verification.md).
