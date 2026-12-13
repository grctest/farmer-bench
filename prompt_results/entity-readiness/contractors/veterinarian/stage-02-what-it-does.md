# Stage 2 - What it actually does versus what it only records

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consult produces a suggestion, not a healed herd | `advanceConsultationNight` writes `confidence` and `suggestion` to the request record only; no livestock mutation exists in the consultation engine | source-verified: `src/farmbench/engine/consultation.ts:527-722` |
| Suggestion is bounded | `CONSULT_SUGGESTIONS` = investigate/treat/change_plan/seek_second_opinion/no_action; the reply picks from `CONFIDENT_CONSULT_SUGGESTIONS` or the low-confidence override | source-verified: `consultation.ts:170-190,555-580` |
| Advice is never hidden truth | confidence/suggestion are derived from published accuracy, bias, brief quality and a seeded draw, not from herd truth | source-verified: `consultation.ts:555-580`; `lat.md/information-programs.md#Professional consultations` |
| Real health change comes from `call_vet` | `callVetLivestock` posts the fee and applies `clearHerdDisease` + `healthPct + 10` (bounded at 100) | source-verified: `src/farmbench/engine/livestock/call-vet.ts:14-90` |
| `call_vet` refuses a healthy herd | `healthPct >= 100 && disease === undefined` -> `VALIDATION_ERROR` | source-verified: `livestock/call-vet.ts:37-42` |
| No consultation path changes herd state | grep of the consultation engine for herd writes finds only `applyNutritionistAdvice` (nutritionist, not vet) | source-verified: `consultation.ts:774-994` |
| No procedure path produces advice | the procedure handlers do not write consultation records | source-verified: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1577-1598` |

## Notes

- The vet consult is advice; the vet visit, pregnancy check, assisted birth, euthanasia and routine care are separate priced procedures.
- `call_vet` is gated by a script (`issue_vet_script`), so advice → procedure is not a single paid step (see VET-03).
