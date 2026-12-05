# 4 Routine procedures — Fully functional at source level (source-verified)

| Path | Evidence |
|---|---|
| `manage_livestock dehorn/castrate/tag_id/hoof_trim/dental` | via `manageLivestockHusbandry` (registry-livestock-husbandry.ts:74) → `applyRoutineProcedure` (routine-husbandry.ts:213); ROUTINE_PROCEDURES:39 species gates (`procedureAllowsSpecies:108` → SPECIES_NOT_ALLOWED); skill from `routineOperatorSkill:125` (state worker skill, owner=1) — caller skill ignored; dehorn/castrate additionally `routineProcedureQualified` (livestock_safety cert or stockperson seam :165) → OPERATOR_NOT_QUALIFIED |
| Complications | seeded draw `uniform(seed,'husbandry.routine',...) < complicationRate` (:266); complication → +50% cost, 14d withdrawal treatment via recordTreatment (:278); records bounded MAX_PROCEDURES_PER_HERD=20 with monotonic sequence (:246); welfare score `husbandryProcedureScore` |
| Cash | cost = procedure.cost × max(1,head) (:259), INSUFFICIENT_FUNDS before mutation |
| `manage_herd_work schedule/trim/weigh/drench` | `herd-work.ts:scheduleHerdWorkDay:258, runHoofTrimSession:408, runWeighSession:329, runDrenchDecision:448`; Night `advanceHerdWorkNight:586` ← labor-system.ts:844 (both paths); fridge effects in Night pass |
| Duplication direct vs mustered | both routes funnel to applyRoutineProcedure/recordCareTask stamps; careTaskClaimedThisTick guard for pen_cleaning (:228) + recordCareTask one-paid-stamp/day (care.ts:534) prevent double-pay/double-procedure in same tick traced |

Sheep-relevant: hoof_trim allowed species include sheep per ROUTINE_PROCEDURES
table (dehorn restricted to cattle-type species by allowedSpecies — sheep
horn work correctly refused). FEC/drench state-derived comparison in stage 5.
