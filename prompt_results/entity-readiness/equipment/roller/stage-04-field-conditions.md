# Stage 4: Best and worst field conditions

Verdict: **Functional**.

Best: a trafficable, correctly moist seedbed where firming improves seed-to-soil contact. Worst: mud, frost, crust and compaction.

Trace: `get_field_status` (`src/farmbench/tools/registry/observability.ts:505-650`,
publishes `trafficable`, `trafficabilityReason`, `compaction`, `soilWaterMm`)
→ field-work gate (`src/farmbench/tools/registry/field-work.ts:195-205`) →
`weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`) →
roll settlement (`src/farmbench/engine/crop-operations.ts:2156-2300`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery.ts:218-241` | Matches | source-verified |
| Cold-season wearFactor vs in-season | `machinery-system.ts:454-456`; `COLD_WEAR_MULTIPLIER` `machinery.ts:206` | Source = **4** cold vs 0.5 mild (brief says 2) | source-verified (value differs) |
| `machineGrounded`/`machineWorkRateFactor` read persisted condition | `machinery.ts:427-434, 689, 758`; applied `scheduler/index.ts:1103-1106` | 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40 | source-verified |
| Trafficability visible before scheduling | `observability.ts:589-643`; `soilTrafficabilityReason` `src/farmbench/engine/soil.ts` | Yes | source-verified |
| Wet rolling caps/crusts the surface and costs emergence | `crop-operations.ts:2178-2184` (`tooWet = saturation > 0.85`), yield ×0.97, crust accumulator advanced | Yes | source-verified |
| Frozen field paused | `machinery-system.ts:300-310, 539-548` | Pause + notice | source-verified |
