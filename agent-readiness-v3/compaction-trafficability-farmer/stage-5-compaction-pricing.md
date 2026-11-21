# Stage 5 — Compaction pricing

**Do compaction uplift costs and relief reach yield and operations, or is structure protection cosmetic?**

## Intended behavior

`lat.md/enterprise-economics.md#Enterprise economics#Varieties and soil grading` says `compactionUplift` prices compaction. `lat.md/crops.md#Crops and soil#Soil` tracks compaction in the soil model; `lat.md/crops.md#Crops and soil#Tillage strategy and field plans` says per-pass physics and policy multipliers move compaction; `lat.md/crops.md#Crops and soil#Yield and harvest` applies stress multipliers to yield. A structure guardian should be able to pay to avoid wet passes and harvest a yield premium for low compaction.

## What works now

- The published helper is correct in isolation: `compactionUplift` (`src/farmbench/engine/soil-grading.ts:93-116`) clamps weight/tyre inputs, applies wet multipliers when `saturation > 0.85`, halves uplift for a `trafficLaneId`, and caps at 0.25. Direct probe: dry 5,000 kg/200 kPa → `0.0184`; wet (0.9 saturation) → `0.0886`; wet with lane → `0.0443`.
- A yield channel exists: `physicalQualityRaw` multiplies by `(1 - 0.2 × clamp(compaction))` in `src/farmbench/engine/agronomy.ts:849-851`, and nightly freeze-thaw/policy relief decays `field.compaction` (`:760-767`, `src/farmbench/engine/tillage-policy.ts:100-114`).
- Settlement call sites exist: `src/farmbench/engine/crop-completion.ts:610-641` and `src/farmbench/engine/crop-operations.ts:983-993` add uplift to `field.compaction` and write it back (`:664`, `:1056`).

## What is broken / missing now

- **Uplift is always zero in a normal run (CT-01, Critical).** `completeWorkOrder` clears `machineId` and `operatorId` (`src/farmbench/engine/scheduler/work-orders.ts:1053-1064`) before the scheduler calls `applyFieldOperationCompletion` (`src/farmbench/engine/scheduler/index.ts:1195-1200`) and the crop completion hook. `machinePhysicsForOrder` (`src/farmbench/engine/crop-operations.ts:86-131`) returns `{}` when `order.machineId === null` (`:119`), so even a machine stamped with 8,000 kg / 180 kPa via `configure_machine` contributes nothing. Probe: after configuring the chisel plow and completing a till order, `compaction` was still undefined. Direct helper values above are therefore unreachable through the public dispatcher.
- **The wet branch is unreachable even if physics were preserved.** Both call sites pass `saturation: field.soil.saturation` (`crop-operations.ts:985`, `crop-completion.ts:634`), a texture constant of 0.415–0.51 (`src/farmbench/engine/soil.ts:88-131`). `compactionUplift` sees `wet = false` always and the `+0.15` smearing penalty at `crop-operations.ts:988-990` / `crop-completion.ts:638-640` never fires. Wet-field traffic does not cost more than dry traffic. (CT-01)
- **The yield lever is never exercised.** Because `field.compaction` is never set on a fresh run, the `1 - 0.2 × compaction` quality factor is exactly 1 for the whole season. Tillage relief and the guardian's restraint have no yield or NAV consequence. (CT-01)
- **Compaction is not observable through the primary read.** `get_field_status` omits `compaction` (`src/farmbench/tools/registry/observability.ts:158-192`), though `buildObservation` includes it when present (`src/farmbench/engine/observe.ts:667-669`). With compaction permanently absent, the agent cannot price relief. (CT-04)
- **Controlled traffic cannot be bought.** `trafficLaneId` is read by `compactionUplift` but exposed by no tool schema (CT-01).

## Exact fixes

1. Preserve the bound machine's physics through completion: add `implementWeightKg`, `tyrePressureKpa`, `trafficLaneId` to `WorkOrderEffectData` at activation and read them in `machinePhysicsForOrder` before the `machineId === null` fallback (`src/farmbench/engine/crop-operations.ts:94-119`); alternatively stop clearing `machineId` in `completeWorkOrder`.
2. Feed a live wetness measure: change `saturation: field.soil.saturation` to `saturation: Math.min(1, field.soil.waterMm / 1000 / field.soil.saturation)` at `crop-operations.ts:985` and `crop-completion.ts:634`, and use the same expression for the `> 0.85` checks at `:988` / `:638`.
3. Expose `trafficLaneId` on `configure_machine` (`src/farmbench/tools/registry/machinery-configure.ts:248-331`) and in fallback arg keys, so the 0.5 confined-traffic discount is reachable.
4. Add `compaction` and a `compactionYieldFactor` preview to `get_field_status` and `get_field_budget`, so the agent can compare "wait/tiled/controlled-traffic" options before a pass.

## Status

CT-01 NEW (Critical). This is the single largest gap for this persona: the signature mechanic is documented, helper-complete, and dead in live play.
