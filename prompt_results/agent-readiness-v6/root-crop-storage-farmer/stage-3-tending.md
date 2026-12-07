# Stage 3 — Tending

Tools: `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field` (all zone-aware on the whole-field verbs). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Verbs registered in `fieldWorkToolEntries`; zone scope is a first-class argument | source-verified | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `lat.md/crop-operations.md` |
| Reachable | Label/REI and harvest gates, work windows, trafficability, residual-herbicide interval | source-verified | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`; `src/farmbench/engine/application-constraints.ts#harvestAllowed`; `src/farmbench/engine/soil.ts#isTrafficable` |
| Executed | Work orders settle through `applySprayWorkOrder` / fertilizer handler / `applyIrrigateCompletion` | source-verified | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` |
| Effective | Blight pressure feeds `potatoBlightQuality` at harvest; nutrient uptake settles; spray efficacy is graded | source-verified | `src/farmbench/engine/agronomy.ts:1677`; `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` |
| Observable/recoverable | `scout_field` publishes cost-ordered weed ladder and resistance advice; blocked field reason surfaced | source-verified | `lat.md/crops.md#Soil` |
| Settled/durable | Applications persist; postings keyed by order id so replay cannot double-charge | source-verified (design) | `lat.md/crop-operations.md#Operation handlers` |
| Repeatable/economical | Resistance accrues per same-mode pass; economics per season unproven | source-verified mechanic / not re-probed | `lat.md/crops.md#Crop quality and rotation memory` |

## Trace

- **Tool/schema:** spray takes product, rate, field/zone; fertilizer takes product and rate; irrigate takes bounded mm and machine/operator binding.
- **Registration/availability:** all in the field-work registry group; phase and work-window gated.
- **Handler:** `applySprayWorkOrder`, `applyFertilizerWorkOrder`, `applyIrrigateCompletion`.
- **Engine mutation:** soil nutrient/water pools, crop protection quality, resistance stamps.
- **Scheduler/Night caller:** scheduler completes work orders; agronomy Night advances stored quality and burst-pipe charges.
- **Persisted state/invariants:** soil, spray history, resistance records; invariant-checked.
- **Observation/alert:** alerts for spray windows, REI, weed resistance; enabling tools named.
- **Ledger/NAV:** product and energy costs post; no NAV asset from a spray.
- **Source symbol:** `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`.

## Verdict

Partially verified, no stage-specific defect established. Label/REI gates and zone fan-out have live handlers.
