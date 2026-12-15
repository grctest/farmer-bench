# Prompt update log - PU36

- prompts/plan-prompt/pest-04-white-mould.md | changed | reading list marked agent-readiness/remediation-state/code-quality-improvements/navigation absent; sclerotinia path corrected to `pests.ts#sclerotiniaDiseasePressure` + `crop-completion-harvest.ts#sclerotiniaHarvestSettlement`; advisory-caller premise and notes line refs (1115→1396) corrected
- prompts/plan-prompt/pest-05-fusarium-head-blight.md | changed | same reading-list, sclerotinia-path, advisory-caller and notes line-ref fixes
- prompts/plan-prompt/pest-06-potato-late-blight.md | changed | same reading-list, sclerotinia-path, advisory-caller and notes line-ref fixes
- prompts/plan-prompt/pest-07-potato-provisional-diseases.md | changed | same fixes plus provisional-profile source comment ref `pests.ts:184-188` → `pests.ts:428-430`
- prompts/plan-prompt/pest-08-waterhemp.md | changed | reading list; notes replaced dead `weedSpeciesTreatmentChargeCents`/`weedChargeMemo` with live `weedPassChargeCents` + `weedChargeOrderTag` dedupe, carryover ref 240→343, resistance-trajectory premise corrected
- prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md | changed | reading list; sclerotinia path corrected in stage 3 and scope guardrail (both occurrences)
- prompts/plan-prompt/processing-01-cheese-line.md | changed | reading list; "integer kilograms" → kilogram quantities; notes: packaged-bonus caveat removed (reachable), CL-01/CL-02 marked resolved, CL-04/CL-05/CL-06 listed
- prompts/plan-prompt/processing-02-butter-line.md | changed | same processing-line fixes
- prompts/plan-prompt/processing-03-canning-line.md | changed | same processing-line fixes
- prompts/plan-prompt/processing-04-freezing-line.md | changed | same processing-line fixes
- prompts/plan-prompt/processing-05-curing-line.md | changed | same processing-line fixes
- prompts/plan-prompt/processing-06-postharvest-lines.md | changed | reading list; seam aligned to `postharvest.ts` (`buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `get_postharvest_status`, graded lot price/gate); 7-day graded shelf life distinguished from processing window; PH-01 moved back to open caveats
