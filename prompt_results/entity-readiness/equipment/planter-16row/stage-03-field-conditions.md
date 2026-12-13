# Stage 3: Best and worst field conditions

Verdict: **Functional**.

Best: a firm, trafficable, adequately dry field wide enough to use the 12.2 m
swath. Worst: wet/crusted/frozen/compacted ground, where the wide implement
magnifies compaction and mud wear.

Trace: `get_field_status` (`src/farmbench/tools/registry/observability.ts:505-650`)
→ `plant_field` booking gate (`src/farmbench/tools/registry-work-order-planting.ts:834-842`)
→ scheduler `machineCapabilityVerdict` for frozen/cold refusals →
`weatherWearMultiplier` at the machinery wear pass
(`src/farmbench/engine/machinery-system.ts:372-379, 454-456, 504`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Agent sees soil temperature, moisture, trafficability before committing | `observability.ts:589-643` | `trafficable`, `soilWaterMm`, `soilTempC`, `waterFilledPoreSpace`, `trafficabilityReason`, `compaction` all published | source-verified |
| Untrafficable field refuses a plant order | `registry-work-order-planting.ts:834-842` | `FIELD_NOT_TRAFFICABLE` with `soilTrafficBlock` unless `trafficOverride:true` | source-verified |
| Frozen ground stops active work | `machinery-system.ts:300-310`, pause at `539-548` | Active order paused `frozen_ground`; `FROZEN_GROUND` notice | source-verified |
| Mud wear ×2.5, frozen ×1.6, forced ×1.5 | `weatherWearMultiplier` `src/farmbench/engine/machinery.ts:218-241`; constants `198-214` | Exactly 2.5 / 1.6 / 1.5 (forced multiplies the base) | source-verified |
| Grounded machine refuses work | `machineGrounded`/`GROUNDED_CONDITION` `machinery.ts:689, 758`; verdict `machine-capability.ts:186-197`; pause `machinery-system.ts:346-355` | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`), `repair_machine` enabling tool | source-verified |
| Wide implement magnifies damage | `compactionAfterPass` `src/farmbench/engine/crop-operations.ts:454-472`; weight fold `src/farmbench/engine/crop-completion.ts:1167-1190` | Compaction uplift rises with implement weight; per-acre cost is paid on every planted acre | source-verified |

## Notes

- `machineGrounded` gates **machine condition**, not field trafficability; the
  field side is the trafficability gate and the frozen pause. The prompt text
  conflates the two authorities, but both refusals exist with distinct codes.
- Trafficability is risk-weighted into the window only through mud/frozen wear
  and compaction; there is no explicit yield discount for planting into
  wet-but-trafficable soil beyond the seedbed/saturation factors in
  `plantingSeedbedFactor`.
