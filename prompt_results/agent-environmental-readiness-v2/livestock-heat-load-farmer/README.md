# Livestock heat-load farmer readiness audit

Audit of whether rising `tMax` and heat load (intake, gain, milk, fertility, shelter mitigation) work end-to-end through FarmBench's public tool surface over a 365-day season. Prompt: `prompts/environmental-prompts/22-livestock-heat-load-farmer.md`.

## Verdict

**Partially ready.** Heat bands, intake loss, shelter relief, thermal mortality and heat-aware conception/gestation paths all exist and mutate state. Two problems cap the tech tree: the same heat factor is computed in two places and then cancelled/re-applied inconsistently in the tick, and an unmanaged layer flock is heat-penalised twice.

## Documents

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: tMax, thermal bands, herd status, ration and shelter inventory |
| [02-thermal-band-detection.md](02-thermal-band-detection.md) | `thermalBandsForDay`, `heatIntakeFactor` thresholds |
| [03-intake-and-ration-response.md](03-intake-and-ration-response.md) | Heat-adjusted intake and gain/milk math |
| [04-shelter-mitigation.md](04-shelter-mitigation.md) | `shelterThermalRelief`, `mitigateThermalLoad` state mutation |
| [05-fertility.md](05-fertility.md) | `heatFertilityFactor`, `conceptionProbability`, reproduction pass |
| [06-hazards.md](06-hazards.md) | Condition drift, heat-hazard triggers, warnings before losses |
| [07-profit.md](07-profit.md) | Whether mitigation is rewarded over a fixed-seed year |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | Verification record and residual uncertainty |

## Primary evidence

- Docs: `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Code: `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/advanced-reproduction.ts`, `src/farmbench/engine/livestock-genetics.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
