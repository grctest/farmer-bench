# Stage 7 - Safety, PPE and health

Stage verdict: **Fully functional** technically for the worker; animal-welfare gates are covered in
stages 2 and 9.

Injury is a persisted, availability-removing condition with a comp-claim consequence, PPE and
certification feed the hazard rate, and injury days recover in the Night pass.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Injury roll | `rollInjury` (labor-system.ts:269-330): only for hands with >= 6 h worked (ergonomic) or >= 8 h (safety), seeded on the `labor` stream, serious when uncertified and fatigue > 60. |
| Availability gate | [[src/farmbench/engine/labor.ts#workerAvailable]] refuses an injured/ill hand (470-484); dispatch, `assign_task`, `husbandry_task` and duties all read it. |
| Recovery | `daysRemaining` decrements each Night and clears at zero (labor-system.ts:712-731). |
| PPE/certs | `ppeStatus(state).factor`, `isSafetyCertified(certifications)` and heat factor weight the rate (labor-system.ts:296-306); loader gate with `loader_operation` (labor.ts:641-732). |
| Comp claim | Post-injury claim priced from daily wage and lost days, posted to `insurance`/`cash` (labor-system.ts:948-1006; labour-management.ts:799-838). |
| Time off | `rest_worker` (labor.ts:830-878) books `timeOffDays`; the Night branch recovers fatigue and morale. |

## Findings

- **LW-09 (Low)** - `rest_worker` computes `restNights = max(1, ceil((fatigue - 89) / 12))` without
  requiring `fatigue >= 90`, so it books a rest night (and the +5 morale) for a rested hand.
- Note: a livestock hand whose day is only 0.25-2 h chores cannot be injured (the >= 6 h eligibility),
  so injury is effectively a long-day or field-work hazard for this role.
