# Stage 4: Best and worst field conditions

Verdict: **Functional**.

Best: dry-enough, trafficable cover stand with biomass worth returning. Worst:
mud, frost, compacted/stony seedbed, cover too immature for N.

Trace: `get_field_status` (`src/farmbench/tools/registry/observability.ts:505-650`)
→ field-work gate (`src/farmbench/tools/registry/field-work.ts:195-205`) →
`weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:218-241`) →
settlement `src/farmbench/engine/crop-operations.ts:1436-1530, 2100-2160`.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery.ts:218-241` | Matches | source-verified |
| Cold wearFactor vs in-season | `machinery-system.ts:454-456`; `COLD_WEAR_MULTIPLIER` `machinery.ts:206` | Source = **4** cold vs 0.5 mild (brief says 2) | source-verified (value differs) |
| `machineGrounded`/rate read from persisted condition | `machinery.ts:427-434, 689, 758`; `scheduler/index.ts:1103-1106` | 1 at ≥70, 0.8–0.9 at 40–69, 0 below 40 | source-verified |
| Trafficability reaches observation before commit | `observability.ts:589-643`; `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts`) | Yes | source-verified |
| Frozen field paused | `machinery-system.ts:300-310, 539-548` | Pause + notice | source-verified |
| Poor mulch conditions are priced, not ignored | `MULCH_POOR_CONDITION` notice + added compaction (`crop-operations.ts:2100-2150`) | Yes | source-verified |
