# Stage 3: Best and worst field conditions

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order`, `get_field_status`, `get_machinery_status` expose gates and observations |
| Reachable | PASS | moisture/compaction/trafficability disclosed before commit; `trafficOverride` is an explicit option |
| Executed | PASS | `isTrafficable(field.soil) \|\| trafficOverride` and `workWindowGateForOrder` at order creation; Night frozen pause |
| Effective | PASS | mud/frozen/forced wear and fuel multipliers applied; wet/frozen orders refused |
| Observable and recoverable | PASS | `soilTrafficabilityReason`, `deepCompaction`, `rootingDepthCm`, `waterMm`, `fieldCapacityMm` in observations |
| Settled and durable | PASS | frozen orders paused and notices stamped; weather context persisted implicitly in state |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

Best case: a dry, trafficable field with `deepCompaction` within shank reach. `get_field_status` (`tools/registry/observe.ts`, built from `engine/observe-views.ts`) publishes `waterMm`, `fieldCapacityMm`, `trafficabilityReason = soilTrafficabilityReason(field.soil)`, `deepCompaction` and `rootingDepthCm` (observe-views.ts lines 3178–3183, 3420–3425, 3536), so the agent sees moisture, compaction and trafficability before committing. `soilTrafficabilityReason` (`engine/soil.ts:466`) returns `frozen` when `temperatureC < 2`, `saturated` when available-water fraction / WFPS exceed thresholds, else `trafficable`.

Worst case: wet or frozen. `start_work_order` (`tools/registry-work-orders.ts:1058`) passes `isTrafficable(field.soil) || trafficOverride` to `workWindowGateForOrder`; a saturated or frozen field is refused unless `trafficOverride: true` is explicitly supplied. At Night, `createMachinerySystem` (`machinery-system.ts:278–304`) pauses orders whose field resolves `frozen` rather than wearing them harder; a disclosed `trafficOverride` continues. `machineGrounded`/`GROUNDED_CONDITION = 40` additionally grounds the implement.

When work is forced or conducted in bad conditions, `weatherWearMultiplier` (`machinery.ts:179`) applies mud ×2.5, frozen ×1.6 (else 1), multiplied by forced-work ×1.5; `terrainFuelUplift` adds mud 0.15, frozen 0.05 and forced 0.10. `workWeatherContext` (`machinery-system.ts:159`) derives water fraction and temperature from field soil plus `weatherForRunDay`, so a 3 m shank pass is a real window decision, not a catalog number. `applyMachineWear` (`machinery.ts:265`) records `mudWorkHours` / `weatherWearDeltaPct` when the multiplier exceeds 1.

## Entity-specific checks

- No-till fields are refused via `tillageSystemForbids(field, 'till')` → `TILLAGE_SYSTEM_CONFLICT` (registry-work-orders.ts:967); a no-till policy gap is a stage-9/11 concern, not a missing moisture gate.
- `COLD_WEAR_MULTIPLIER = 4` is applied by `machinery-system.ts` when `isFreezingSeason` holds (line 438–440), so early-spring frozen work (if forced) wears shanks hard.

## Findings

- No stage-specific finding.

Back to the [pack index](../README.md).
