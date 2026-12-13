# Stage 7 - Safety, PPE and health

Stage verdict: **Partially functional**.

Injury and PPE are real for the worker and the care-task health effects are recorded, but a biosecurity breach mostly surfaces as a notice or a bounded penalty, and deadstock disposal does not require the stockperson.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Injury | `rollInjury` (labor-system.ts:269-330) for >= 6/8 h days; [[src/farmbench/engine/labor.ts#workerAvailable]] removes injured hands (470-484); recovery at Night (712-731). |
| PPE | `ppeStatus(state).factor` feeds the injury rate (labor-system.ts:296-306); machine-work PPE gate at activation (registry-work-order-activation.ts:491-520). |
| Night work + fatigue | 5 fatigue per exposure minus 12 recovery (labor-system.ts:100-110, 1157-1186). |
| Deadstock | `husbandry_task dispose` (`dispose` is NOT in `SPECIALTY_FOR_CARE_TASK`), renderer 5,000 c / compost 1,500 c, late fine, dead individuals removed (animal-care.ts:650-760). |
| Biosecurity | Quarantine blocks sale outlets (registry-livestock-sales.ts:1726-1766); disease standstill and the held milk gate are engine state (livestock.ts; registry-livestock.ts:1518-1540); herd disease mortality and health penalties are applied by the herd tick (livestock-tick.ts:1150-1230). |

## Findings

- **STK-04 (Medium)** - quarantine is an instant unbound action, so the stockperson does not perform it.
- Confirmations: an injured hand is removed everywhere `workerAvailable` is read; a quarantine or standstill produces a real sale block rather than a notice alone.
