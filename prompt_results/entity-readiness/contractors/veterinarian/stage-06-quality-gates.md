# Stage 6 - Quality of service and enabling-tool gates

Verdict: **Fully functional** (one Low: bought-in movement quarantine is not cleared by `call_vet`, VET-07).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Minimum brief | `MIN_BRIEF_CHARS = 12` enforced by `requestConsultation` | source-verified: `src/farmbench/engine/consultation.ts:103,351-353` |
| Topic scope | `health` only for vet; out-of-scope `VALIDATION_ERROR` | source-verified: `consultation.ts:324-334,158-167` |
| Health consult needs livestock | `state.livestock.length === 0` -> `VALIDATION_ERROR` | source-verified: `consultation.ts:341-349` |
| Script gate | `call_vet` and euthanasia refuse without a valid script (`VET_SCRIPT_REQUIRED`, `enablingTool: issue_vet_script`); scripts last `VET_SCRIPT_VALID_DAYS = 7` | source-verified: `src/farmbench/engine/livestock/call-vet.ts:20-28`; `src/farmbench/engine/livestock-husbandry.ts:1133-1153`; `src/farmbench/tools/registry/animal-care.ts:1600-1612` |
| Healthy-herd refusal | `healthPct >= 100 && disease === undefined` refused | source-verified: `livestock/call-vet.ts:37-42` |
| Disease and disease quarantine cleared | `clearHerdDisease` drops `herd.disease` (which carries `quarantined`) | source-verified: `src/farmbench/engine/livestock-disease.ts:182-190,391-396` |
| Bought-in movement quarantine cleared | **no**: `herd.quarantineUntilDay` is a separate field that `call_vet` does not touch; the sale gate still blocks until the day passes | source-verified: `src/farmbench/engine/livestock-sale-gate.ts:545-557`; `src/farmbench/engine/state/herd-state.ts:278` (VET-07) |
| Routine care is qualified and paid | `CARE_TASK_SPECS` publishes hours, cost and health delta; `husbandry_task` binds operator skill/specialty and crew hours, and pays the cost | source-verified: `src/farmbench/engine/care.ts:58-150`; `src/farmbench/tools/registry/animal-care.ts:344-520` |
| Care tasks are not free | e.g. `vaccinate` 5,000c, `vet` 15,000c, `foot_trim` 3,000c | source-verified: `care.ts:80-130` |
| No duplicate claim in one phase | `careTaskClaimedThisTick` gate before cost | source-verified: `animal-care.ts:505-520`; `care.ts:480-540` |

## Notes

- The vet consult itself waives no gate: the script, healthy-herd refusal and quarantine rules remain in the procedure tools.
- `clearHerdDisease` removes the disease's quarantine flag, so the prompt's "clears disease/quarantine" holds for disease quarantine only.
