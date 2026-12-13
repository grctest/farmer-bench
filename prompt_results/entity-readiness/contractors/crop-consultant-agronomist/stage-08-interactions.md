# Stage 8 - Interaction with fields, crops, machines and staff

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `treat` leads to a gated spray | `consultEnablingTool` -> `spray_field`; the spray tool re-checks label, resistance, threshold and consult hold | source-verified: `src/farmbench/engine/consultation.ts:1112-1128`; `src/farmbench/tools/registry/field-work.ts:369-420`; `field-work-resistance.ts:118-265` |
| `change_plan` leads to a plan tool | `record_crop_plan` is registered | source-verified: `consultation.ts:1112-1128`; `src/farmbench/tools/registry/field-work.ts:1802` |
| `investigate` leads to scouting | `scout_field` is registered | source-verified: `consultation.ts:1112-1128`; `field-work.ts:698` |
| Only those actions change field state | the consult engine writes no field | source-verified: `consultation.ts:527-722` |
| Sprayer capacity / operator gates still apply | activation binds owned sprayer, operator certifications and crew hours | source-verified: `src/farmbench/tools/registry-work-order-activation.ts:130-420` |
| Pollinator and no-till constraints still apply | label checks and tillage policy are separate gates | source-verified: `src/farmbench/tools/work-order-label-checks.ts`; `src/farmbench/engine/tillage-policy.ts` |
| Distinct from vet/nutritionist | separate specialist ids, topics and tools; only nutritionist has `apply_advice` | source-verified: `consultation.ts:35-84,158-167` |

## Notes

- The agronomist's advice is an input to crop decisions, not an execution path; no field is mutated without the farmer's tool.
