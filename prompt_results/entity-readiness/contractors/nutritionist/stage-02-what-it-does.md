# Stage 2 - What it actually does versus what it only records

Verdict: **Fully functional** (the consult itself is advice-only; the separate `apply_advice` action is audited in stage 12).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consult writes advice only | `advanceConsultationNight` sets `confidence`/`suggestion`; no inventory or herd write | source-verified: `src/farmbench/engine/consultation.ts:527-722` |
| Advice is bounded | one of the five published suggestions | source-verified: `consultation.ts:170-190` |
| No hidden free ration change | the only ration writer is the explicit `manage_consultation action=apply_advice` -> `applyNutritionistAdvice`; it never runs from the reply path | source-verified: `src/farmbench/tools/registry/consultation.ts:242-262`; `consultation.ts:776-994` |
| Conflict-driven advice distinguishable | `conflictOfInterest` persisted, `conflictNoted` at reply, `SECOND_OPINION_REQUIRED` at application | source-verified: `consultation.ts:436-450,639,810-815` |
| Fee alone improves production | no: the fee posts to `professional_fees` and changes no herd or feed state | source-verified: `consultation.ts:452-475` |

## Notes

- Applying advice is a second, explicit decision: it consumes real feed inventory and updates the herd ration record.
