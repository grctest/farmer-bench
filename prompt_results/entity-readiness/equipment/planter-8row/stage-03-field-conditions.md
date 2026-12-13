# Stage 3 - Best and worst field conditions

**Verdict: Fully functional** (source-verified; one Low documentation drift).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Untrafficable field refused | field trafficability gate in `src/farmbench/tools/registry/field-work.ts` / `src/farmbench/engine/crop-operations.ts` | source-verified |
| Grounding | `src/farmbench/engine/machinery.ts#machineGrounded`, `#GROUNDED_CONDITION` | source-verified |
| Mud x2.5 (water >= 0.85), frozen x1.6 (< 2 C), forced x1.5 | `#weatherWearMultiplier` | source-verified |
| Cold factor (source 4) vs warm 0.5 | `src/farmbench/engine/machinery-system.ts`; `#COLD_WEAR_MULTIPLIER` | source-verified |
| Soil temperature/moisture visible before committing | field/weather observations in `src/farmbench/engine/observe.ts#buildObservation`; planting window checks in `registry-work-orders.ts` | source-verified |
| Width and capacity drive acres/time | catalog 6.1 m, 5 ac/h; `src/farmbench/engine/physics.ts#wearHours` / operation plan | source-verified |

## Notes

- Best: firm, dry, trafficable seedbed at the right soil temperature; the 5 ac/h rate and 6.1 m width then translate into a real planting window.
- Worst: wet, crusted, frozen or compacted ground; the gate refuses rather than silently accepting, and a forced pass takes the documented wear/uplift.
- **PL-F04 (Low)**: cold wear factor is 4 in source, not the prompt's 2.
- No field scenario was probed.
