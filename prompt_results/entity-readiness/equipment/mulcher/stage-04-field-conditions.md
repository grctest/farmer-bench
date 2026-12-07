# Stage 4 — Best and worst field conditions

**Question:** Do mud/frost/forced multipliers, cold-season wear, persisted-condition grounding and trafficability reach the agent before a mulch pass?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `src/farmbench/engine/machinery.ts:193` | source-verified | Pass |
| Cold-season wear factor 4, warm 0.5 | `src/farmbench/engine/machinery-system.ts:448`; `COLD_WEAR_MULTIPLIER` `machinery.ts:181` | source-verified | **Drift (prompt says 2)** |
| Grounding/work rate from persisted condition | `machineGrounded` `machinery.ts:705`; `machineWorkRateFactor` `:374` | source-verified | Pass |
| Trafficability reaches progress gate | `scheduler/index.ts:613`; `isTrafficable`/`soilTrafficabilityReason` in field state | source-verified | Pass |
| Soil condition affects mulch incorporation | `src/farmbench/engine/crop-operations.ts:1947` (saturated ×0.8, frozen ×0.75, stony ×0.85, compaction added) | source-verified | Pass |

## Trace

Order active → weather context → `weatherWearMultiplier`/`terrainFuelUplift` → wear/fuel uplift persisted → mulch completion reads `field.soil.saturation`, `temperatureC`, `stoneLoad` → residue factor and compaction delta → `MULCH_POOR_CONDITION` notice when degraded.

## Specifics and gaps

- Best ground (dry, trafficable, mature cover) and worst (mud, frost, stony, immature) are both representable and consequential.
- Prompt drift: cold wear is 4, not 2 (MULCHER-03).
