# Stage 4 - Irrigation and fertility

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Irrigation work order exists | source-verified | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder` (also `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`) | Registered |
| Fertilizer work order exists | source-verified | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | Registered; reads the latest soil test for corn MRTN and warns, does not override |
| Activation binds resources or hints | source-verified | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | Proposal kept with `activate_work_order` hint when resources cannot bind |
| Scheduler completes work | source-verified | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | Settles plant/spray/fertilize/harvest orders |
| Paid inputs change live factors | source-verified | `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `src/farmbench/engine/soil.ts#nutrientSufficiency` | Nutrient and water quality enter the daily product; not a log only |
| Caller moisture/price inputs are ignored | source-verified | `src/farmbench/engine/water-rights.ts#resolveIrrigationCallerInputs` | Echoed as ignored; depth/cost derive from persisted rights |
| Label / REI gates | source-verified | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS` | PHI, REI, plant-back, buffer, unlabeled crop block by default |
| Weather windows | source-verified | `src/farmbench/engine/scheduler/carry-over.ts#ResumeConditions` | Closed set of weather resume conditions |

## Trace

- Public tool/action + schema: `create_work_order` (`irrigate`/`fertilize`), `activate_work_order`, `irrigate_field`, `fertilise_field`.
- Registration/availability: field_work; requires stand, water right/well for irrigation, fertilizer inventory for fertilizer.
- Handler: work-order creation -> activation -> scheduler -> `applyCropWorkOrderCompletion` -> `applySprayWorkOrder`/`applyFertilizerWorkOrder`.
- Engine mutation: soil moisture/nutrients, stand quality, pesticide deposit, resistance stamps.
- Scheduler/Night: `runScheduler` posts fuel, wear and completion; agronomy tick draws nutrients.
- Persisted state/invariants: soil pools, spray stamps, resistance records; hub invariants bound chemical state.
- Observation/alert: field status, scouting advice, label warnings.
- Ledger/NAV: water/fuel/fertilizer costs post; yields settle later.
- Repeatability: second order works; replay is order-id keyed.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified). No flower-specific irrigation or fertigation defect found; `planFertigationZoneRates` caps a batch at 6 zones.
