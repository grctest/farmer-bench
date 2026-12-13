# Stage 2 - What it actually does versus what it only records

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consult records advice only | `advanceConsultationNight` writes `confidence`/`suggestion` to the request; it does not touch fields, crops or pests | source-verified: `src/farmbench/engine/consultation.ts:527-722` |
| Advice is bounded | one of investigate/treat/change_plan/seek_second_opinion/no_action | source-verified: `consultation.ts:170-190` |
| Real effect needs the farmer's tool | `consultEnablingTool` maps treat -> `spray_field`, change_plan -> `record_crop_plan`, investigate -> `scout_field`; those tools are registered separately | source-verified: `consultation.ts:1112-1128`; `src/farmbench/tools/registry/field-work.ts:369,698,1802` |
| No free treatment | spraying still passes label/PHI/REI, resistance and threshold gates | source-verified: `src/farmbench/tools/registry/field-work-resistance.ts:118-265`; `src/farmbench/tools/registry/field-work.ts:417` |
| Conflict distinguishable from action | `conflictNoted: true` is written on conflicted replies; the dossier keeps `conflictOfInterest` | source-verified: `consultation.ts:639,1318-1350` |
| No path where the fee alone changes crop state | the fee is a `professional_fees` ledger entry; no crop write | source-verified: `consultation.ts:452-475` |

## Notes

- Advice and intervention are distinct products. The agronomist's reply can at most create a hold on spraying (stage 6), never a spray.
