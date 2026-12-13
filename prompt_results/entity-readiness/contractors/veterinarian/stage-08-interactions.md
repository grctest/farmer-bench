# Stage 8 - Interaction with fields, herds, machines and staff

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consult reaches real herd state | the reply is advisory; the real writes are the procedure paths (`call_vet`, pregnancy check, birth assist, euthanasia, routine care) on the named `herdId` | source-verified: `src/farmbench/engine/livestock/call-vet.ts:14-90`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:671-850,1577-1598` |
| `call_vet` clears disease and adds health | `clearHerdDisease(herd)` + `min(100, health + 10)` | source-verified: `livestock/call-vet.ts:67-73` |
| Care tasks change animal state | `CARE_TASK_SPECS.healthDelta` applied through the shared care helper | source-verified: `src/farmbench/engine/care.ts:58-150`; `src/farmbench/tools/registry/animal-care.ts:520-560` |
| Routine procedures bound to qualified staff/tools | `routineOperatorSkill(state, operatorId)` drives the outcome; the procedure is recorded per herd/day | source-verified: `registry-livestock-husbandry.ts:1373-1435` |
| Herd work distinct from crop-field work | procedure handlers operate on `HerdState`; no field/crop mutation | source-verified: `registry-livestock-husbandry.ts:1577-1598` |
| Standing is persisted, not caller-supplied | `COUNTERPARTY.vet` is read from `state.reputation`; no tool arg sets a score | source-verified: `src/farmbench/engine/reputation.ts:18-41,144-160`; `consultation.ts:402-414` |
| Vet script is herd-scoped | `vetScriptFor(state, herdId, kind)` matches herd and kind and validates the through day | source-verified: `src/farmbench/engine/livestock-husbandry.ts:1140-1153` |
| Euthanasia removes animals and records disposal | `removeHead`, `recordLivestockWriteOff` and a death movement with reason | source-verified: `src/farmbench/tools/registry/animal-care.ts:1590-1700` |

## Notes

- No herd procedure touches fields, machines or crop stands; the only shared systems are the ledger, reputation and care-task capacity.
- Worker capacity matters for care tasks and assisted birth, not for the consult reply.
