# Stage 11 - Observation and the next enabling tool

Verdict: **Partially functional** (NUT-08: the alert names crop tools, not `apply_advice`).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Pending consult / reply day | `consultationAlerts` events carry `arrivalDay`, `arrivalYearIndex`, `briefQuality`, `costCents` | source-verified: `src/farmbench/engine/consultation.ts:1329-1370`; spread at `src/farmbench/engine/observe-views.ts:4410` |
| Budget used | alerts carry `used/max` and `perSpecialist/maxPerSpecialist`; status the same | source-verified: `consultation.ts:1333-1345`; `src/farmbench/tools/registry/consultation.ts:188-195` |
| Conflict flag disclosed | record and status carry it | source-verified: `src/farmbench/tools/registry/consultation.ts:220-235` |
| `CONSULT_REPLY_READY` notice | emitted at Night | source-verified: `consultation.ts:683-694` |
| Suggestion vocabulary | one of the five; invariant-checked | source-verified: `consultation.ts:170-190`; `src/farmbench/engine/state/invariants-extra.ts:1485-1497` |
| Low confidence -> verification | `confidence < 0.6` override | source-verified: `consultation.ts:570-575` |
| Concrete next feed action | **no**: `consultEnablingTool` returns `spray_field`/`record_crop_plan`/`scout_field` for a nutrition reply and never `manage_consultation action=apply_advice` | source-verified: `consultation.ts:1112-1128` (NUT-08) |

## Notes

- The status/advice text is correct, but the structured next tool is a crop tool for a nutrition consult, which can send the agent to the wrong domain.
