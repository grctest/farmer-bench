# Stage 9 - Duties and interactions with herds, crops, machines and stakeholders

Stage verdict: **Partially functional** - this is the core-loop defect.

The manual care paths reach real herd state, but the standing-duty round that the same worker runs
automatically at Night records the care stamp and health credit without the cash cost or the
domain logic that makes the chore real.

## Trace

| Duty | Manual path (source-verified) | Night standing-duty path |
|---|---|---|
| feed/water | `husbandry_task` credits reserves from inventory and stamps the ledger (animal-care.ts:423-620; care.ts:530-593). | `recordCareTask` stamp only; no reserve credit, no feed lot consumed (workforce.ts:730). |
| bedding/clean | stamp + bedding inventory consumed by the livestock tick (livestock.ts:470-500). | stamp only; the nightly bedding draw still runs from inventory regardless (livestock.ts). |
| vaccinate | 5,000 c + cold-chain draw + `vaccinateHerd` on success (animal-care.ts:588-620). | `recordCareTask` +1 health; no 5,000 c, no cold chain, no immunity (workforce.ts:730). |
| deworm/foot_trim/vet | 1,500/3,000/15,000 c, diagnostics recorded (`recordStateDiagnostics`, care.ts:541-545). | +1/+1/+5 health and a stamp; no cost, no diagnostic. |
| shear | wool clip lot through `applyWoolClip` (animal-care.ts:620-635). | stamp only; no wool lot. |
| inspect | diagnostics stamp. | stamp only. |
| dispose | renderer/compost fee, dead individuals removed, late fine (animal-care.ts:650-760). | stamp only; no removal, no fee. |

## Findings

- **LW-01 (High)** - [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] never posts
  `CARE_TASK_SPECS[duty.task].costCents` (line 730) while the manual round does ([[src/farmbench/engine/workforce.ts#runDutyRound]] 517-529). Wages for the hours are still charged through
  `dutyHoursForWorkerOnDay`, so the exploit is: book a daily `vet` duty, pay ~2 h wages, skip the
  15,000 c vet fee and still gain +5 health. `recordCareTask` applies `spec.healthDelta`
  (care.ts:582-592).
- What does reach herd state from the duty path: `recordCareTask` stamps `lastFed`, `lastWater`,
  `lastBedding`, `lastVet`, `lastInspection`, `lastShear` and health, so neglect/freshness readouts
  do update. The health *programme* (immunity, diagnostics, wool, disposal) does not.
- `night_check`/`lambing_watch` do reach a real night consequence: same-day cover halves unattended
  loss (task-assignments.ts:227-270; livestock.ts:516-520; emergency path labor.ts:1716-1726).
- Observation does report duty status, standing duties, bedding age and night exposure:
  [[src/farmbench/engine/observe-views.ts]] 4056-4095 and 4158.
