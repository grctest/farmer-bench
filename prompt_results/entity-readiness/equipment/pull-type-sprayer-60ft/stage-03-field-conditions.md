# Stage 3: Best and worst field and weather conditions

Verdict: **Functional**. The weather/soil context changes real outcomes through
drift, efficacy, label gates and wear.

Best: calm, dry, cool, light wind, no rain forecast, trafficable field.
Worst: high wind toward neighbours, inversion, rain wash-off, flowering crop
next to hives, muddy ground.

Trace: `get_field_status`/forecast (`src/farmbench/tools/registry/observability.ts:505-650`)
→ `sprayLegalContextWithBuffer` (`src/farmbench/tools/work-order-planning.ts`)
→ `createSprayWorkOrder` label gates
(`src/farmbench/tools/registry-work-orders.ts:2030-2135`) →
`applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:851-1100`)
→ `applySprayDriftComplaints`
(`src/farmbench/engine/crop-interventions.ts:342`) →
`weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Agent sees wind, humidity, leaf wetness, forecast rain | `fieldWeather`, forecast tooling, field status | Published before booking; labels derive from them | source-verified |
| Wet field refused | `FIELD_NOT_TRAFFICABLE` `src/farmbench/tools/registry-work-order-planting.ts` gate shared with field work; frozen pause `machinery-system.ts:300-310` | Refused unless `trafficOverride` | source-verified |
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `weatherWearMultiplier` `machinery.ts:218-241` | Matches | source-verified |
| Drift notice changes a real decision | `applySprayDriftComplaints` `crop-interventions.ts:342-420` seeded on wind geometry, only downwind exposed neighbours, reduced by `spray_guard`; drift also cuts deposit efficacy `crop-operations.ts:1020-1040` | Complaint + efficacy loss, not decorative | source-verified |
| High wind / inversion / rainfast gates | label checks `src/farmbench/tools/work-order-label-checks.ts`; strict mode hard-blocks with `LABEL_VIOLATION` | Standard mode records violations; strict refuses | source-verified |
| Grounded machine refuses work | `machineGrounded`/`GROUNDED_CONDITION` `machinery.ts:689, 758`; `machine-capability.ts:186-197` | `MACHINE_OUT_OF_SERVICE`, `repair_machine` | source-verified |

## Notes

- `machineGrounded` is a machine-condition gate, not a field-trafficability
  gate; the field authority is the trafficability refusal and frozen pause.
