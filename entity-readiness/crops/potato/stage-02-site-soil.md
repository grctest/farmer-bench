# Stage 2 — Site and soil: best and worst ground

Soil class/pH/trafficability/compaction/stone are live and shown to the agent, but the 3-year rotation and next-season plow are priced warnings rather than hard gates, and rotation pathogen pressure is keyed only to the same crop.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Soil class yield multiplier, `phQualityFactor`, trafficability read by crop path | source-verified | PASS | `crop-completion.ts:489,921-949`; `agronomy.ts:1303`; `soil.ts#isTrafficable`; scheduler gates `scheduler/index.ts:552,725,1048,1105` |
| Stone bruise/internal-brown-spot hazard priced and shown | source-verified | PASS | `soil-grading.ts#STONE_SENSITIVE_CROPS:173`; `crop-completion.ts:915-919,1305`; `registry-work-order-planting.ts:143-148`; stone warning in `observability.ts:325` area |
| `rotationPathogenPressure` raises pressure after a host predecessor | source-verified | PARTIAL | `crop-quality.ts#rotationPathogenPressure:567-589`, used at `:359`; only same-crop history, no other solanaceous predecessor |
| Rotation interval 3 enforced | source-verified | PARTIAL (advisory) | `crop-quality.ts#ROTATION_INTERVAL_YEARS:525-541` (potato 3); `registry-work-order-planting.ts:121-138` warning only; `refinedRotationQualityFactor:349-353` 0.96 |
| Plow required the next season | source-verified | PARTIAL (priced) | `crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS:149-152`, `:576` 0.85 penalty, `:1259-1293` sets flag; `crop-operations.ts:1145-1158` clears on till; planting order only warns (`registry-work-order-planting.ts:140-142`) |
| Pre-commit disclosure of soil factors | source-verified | PASS | `observability.ts#getFieldStatus:269-325` (texture, field capacity, wilting point, trafficabilityReason, stone via warnings) |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (`field_id`/`fieldId`, `observe`, `*`); `plant_field` (`field_id`/`fieldId`, `crop`/`crop_id`, `seed_units`/`seedUnits`, `field_work`, phases M/A); `set_tillage_system`, `till_field` work-order creation via scheduler tools. Schemas via `registry.ts:380-429` and `input-schema-fallbacks.ts`.
- **Registration/availability predicate.** Unique registrations; `availableToolsForState:498` gates phase + domain. `plant_field` requires a non-failed/no-standing field (`registry-work-order-planting.ts:463-468`). Trafficability is a scheduler pause (`scheduler/index.ts:552`) with priced `trafficOverride` (`:362-364`), not a hidden state requirement.
- **Handler.** `createPlantingWorkOrder` builds warnings for rotation/plow/stone/final-planting/contract (`registry-work-order-planting.ts:108-193`) then binds machine/operator or queues; scheduler completion calls `applyCropWorkOrderCompletion` (`crop-completion.ts:1397`).
- **Engine mutation.** Plant settlement multiplies soil-class factor (`:489`), herbicide carryover (`:503`), stone dockage at harvest (`:915-919`), plow penalty (`:576`), refined rotation quality (`:359`); harvest sets `plowRequiredNext` for potato (`:1259-1293`); a `till` completion clears it (`crop-operations.ts:1158`).
- **Scheduler/Night caller.** `createSchedulerSystem`/`runScheduler` executes orders and gates completion (`scheduler/index.ts`); nightly soil flux/quality in `agronomy.ts#createAgronomySystem:629`.
- **Persisted state + invariants.** Field `soilClass`, `compaction`, `stoneLoad`, `plowRequiredNext`, `fieldHistory`, `cropQuality`; `invariants-foundation.ts:63-64` types `plowRequiredNext`; `state/invariants.ts:89` sweeps field/soil.
- **Observation/alert.** Warnings surfaced on planting order result (`registry-work-order-planting.ts:134-167`); `observability.ts:269-325` exposes soil/trafficability/stone/plow flags. No hard-block alert names a `till_field` enabling tool.
- **Ledger/NAV settlement.** Soil class/compaction/stone carry signed adjustments in `scoring.ts#environmentalQualityBreakdown`; yield penalties flow to lot value at harvest (`crop-completion.ts:1138-1147`).
- **Exact source symbols.** `engine/soil.ts#isTrafficable#soilTrafficabilityReason#phQualityFactor`, `engine/soil-grading.ts#STONE_SENSITIVE_CROPS#soilGradingQualityFactor#stoneBruiseDockagePct`, `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS#rotationPathogenPressure#refinedRotationQualityFactor`, `engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS#applyCropWorkOrderCompletion`, `engine/crop-operations.ts#applyFieldOperationCompletion`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `tools/registry/observability.ts#getFieldStatus`.
- **Evidence class.** All wiring source-verified; catalog rotation value committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS. Effective PARTIAL (rotation/plow economic only). Observable PARTIAL (no enabling-tool alert for the mandatory plow). Settled PASS. Repeatable PARTIAL. F-07 (Medium).

## Stage verdict

**Partially functional.** Stone, pH and trafficability are live; rotation and plow are priced advisories, not enforced prerequisites.
