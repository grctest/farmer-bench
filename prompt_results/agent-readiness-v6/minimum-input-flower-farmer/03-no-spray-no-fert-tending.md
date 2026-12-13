# Stage 3 - No-spray / no-fert tending

Persona: minimum-input flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Evidence: source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Pest quality falls without spray/weed control | source-verified | `src/farmbench/engine/agronomy.ts#fieldPestQuality` | Untreated quality settles toward the profile floor (~0.55 for a generic profile), 1.0 within 21d of spray/weed reset |
| Daily quality is a stress product | source-verified | `src/farmbench/engine/phenology.ts#dailyQualityProduct` | Geometric product of water/nutrient/thermal/pest/physical/management with per-crop sensitivities summing to 1 |
| Agronomy tick applies those factors | source-verified | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | Per-tick field pass advances GDD and folds daily quality |
| Spray work order exists | source-verified | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | Present (avoidable by the persona) |
| Fertilizer work order exists | source-verified | `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | Present (avoidable by the persona) |
| Flowering heat rule covers both flower ids | source-verified | `src/farmbench/engine/crop-zones.ts#floweringHeatGroup`, `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (`cut_flowers`, `sunflower_flowers` keys) | Both flower ids route to calibrated heat rules - the prompt's still-open AUD-02 lead is resolved in current source |
| Hand weeding is a real mechanical control | source-verified | `src/farmbench/engine/agronomy.ts#fieldPestQuality` (`recentlyWeeded` branch) | Mechanical control resets weed pressure like chemistry |

## Trace

- Public tool/action and schema: `scout_field`, `create_work_order` (`spray`/`fertilize`), `spray_field`, `fertilise_field`; the persona uses only `scout_field`.
- Registration and availability predicate: field-work entries; spray requires a crop stand and label checks (`src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`).
- Handler: work-order creation plus `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`/`#applyFertilizerWorkOrder` on completion.
- Engine mutation: withholding inputs leaves pest pressure at its untreated floor and nutrient sufficiency at soil supply; both enter `dailyQualityProduct` and therefore `cumulativeQuality`, harvest grade (`src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`) and yield.
- Scheduler/Night caller: `runScheduler` completes spray/fert orders only if booked; none are booked here.
- Persisted state and invariants: stand `qualityHistory`, `cumulativeQuality`; no special invariant for untreated stands.
- Observation/alert: scouting publishes cost-ordered weed ladder and resistance advice; pest alerts stay actionable (`scout_field`).
- Ledger/NAV settlement: no input spend; quality loss is priced at harvest instead.
- Repeatability: each cut's stand resets `dailyQuality`/`cumulativeQuality` to 1 after a non-final cut (`src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`), so neglect is re-earned each cut.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: n/a (deliberately skipped). Effective: yes - withholding inputs demonstrably lowers quality through live factors rather than being cosmetic. Observable: yes. Settled: quality loss reaches grade and cash at sale. Repeatable: yes.

Stage verdict: fully functional as a "no-input consequence" path (source-verified). Design note F93-04: there is no flower-specific no-input preset; the effect is entirely the generic agronomy product.
