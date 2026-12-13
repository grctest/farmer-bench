# Stage 3: Best and worst field conditions

Verdict: **Functional**.

Best: workable moisture, level surface, manageable residue. Worst: waterlogged,
crusted or frozen ground where the pass smears soil or is impossible.

Trace: `get_field_status` (`src/farmbench/tools/registry/observability.ts:505-650`)
→ field-work window gate (`src/farmbench/tools/registry/field-work.ts:195-205`)
→ frozen pause (`src/farmbench/engine/machinery-system.ts:300-310, 539-548`) →
`compactionAfterPass` (`src/farmbench/engine/crop-operations.ts:454-472, 1830-1845`)
→ `weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Agent sees moisture/trafficability first | `observability.ts:589-643` | `soilWaterMm`, `waterFilledPoreSpace`, `trafficable`, `trafficabilityReason`, `compaction` | source-verified |
| Wet field refused | shared field-work gate; `FIELD_NOT_TRAFFICABLE` | Refused unless `trafficOverride` | source-verified |
| Frozen field refused/paused | `machinery-system.ts:300-310, 539-548`; cold-start gate `machine-capability.ts:273-300` | Pause + `FROZEN_GROUND`; cold-start refusal for fueled units | source-verified |
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery.ts:218-241` | Matches | source-verified |
| Wet pass smears: compaction rises | `crop-operations.ts:454-472, 1830-1845` | Wet base + uplift | source-verified |
| Grounded machine refuses work | `machinery.ts:689, 758`; `machine-capability.ts:186-197` | `MACHINE_OUT_OF_SERVICE`, `repair_machine` | source-verified |

## Notes

- `machineGrounded` is a machine-condition gate, distinct from the field
  trafficability authority.
