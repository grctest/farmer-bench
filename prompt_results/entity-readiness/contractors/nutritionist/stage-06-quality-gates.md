# Stage 6 - Quality of service and enabling-tool gates

Verdict: **Fully functional** for the consult gates; the application gates are audited in stage 12.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Minimum brief | 12 chars | source-verified: `src/farmbench/engine/consultation.ts:103,351-353` |
| Nutrition scope | topic list `['nutrition']`; out-of-scope errors | source-verified: `consultation.ts:158-167,324-334` |
| Conflict surfaced before treat/change_plan | record flag, `conflictNoted`, and `SECOND_OPINION_REQUIRED` before any ration write | source-verified: `consultation.ts:436-450,639,802-815` |
| Ration change respects feed inventory | backed feed lots are required and consumed by value | source-verified: `consultation.ts:842-858,906-950` |
| Enabled tools | `apply_advice` is an action of the registered `manage_consultation` | source-verified: `src/farmbench/tools/registry/consultation.ts:242-262` |
| Caller diagnosis cannot bypass | no argument sets the suggestion, confidence, conflict or second opinion | source-verified: `consultation.ts:1007-1110` |
| Copper safety gate | `assessCopperRisk` is called for selected mineral lots | source-verified: `consultation.ts:866-890`; `src/farmbench/engine/livestock-nutrition.ts:648-675` |

## Notes

- The consult gate is strong: a conflicted reply cannot be applied without a cleared second opinion.
