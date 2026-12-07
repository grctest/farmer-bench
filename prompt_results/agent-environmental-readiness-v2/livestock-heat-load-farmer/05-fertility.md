# Stage 5 — Fertility

Do `heatFertilityFactor` and `conceptionProbability` carry ambient heat into the nightly reproduction pass?

## What works

- `heatFertilityFactor` (`src/farmbench/engine/livestock-ration.ts:890-902`) slides 1.0 → 0.5 between the fertility onset (27 °C) and floor (38 °C).
- `conceptionProbability` (`livestock-ration.ts:547-577`) multiplies semen baseline × heat-detection × nitrogen-tank × heat factor. `tMaxC` is optional so legacy callers keep the thermoneutral baseline.
- Synchronised AI passes real heat: `advanceReproductionNight` resolves the AI-day weather with `weatherForRunDay` and passes `aiWx.tMaxC` into `syncProtocolConception` (`src/farmbench/engine/advanced-reproduction.ts:274-284`), which forwards it into `conceptionProbability` (`src/farmbench/engine/livestock-genetics.ts:914-921`). The suspected dead path is not dead in the current code.
- Gestation loss is also heat-aware: the tick passes `tMaxC` and `rhPct` into `advanceHerdGestation` (`src/farmbench/engine/livestock-tick.ts:787-793`), and `gestationLossProbability` adds `thiConceptionPenalty` when both are present (`src/farmbench/engine/livestock-breeding.ts:366-382`, `:353-359`).

## What is missing or weak

- Two fertility models coexist: `heatFertilityFactor` (tMax-only, linear, floor 0.5) for conception probability, and `thiConceptionPenalty` (THI with humidity, bounded 0.15) for gestation loss. They respond to heat differently, so the same day can heavily cut conception but only mildly raise loss.
- `conceptionProbability` silently defaults to no heat effect when `tMaxC` is omitted. Any breed tool path that does not pass it is thermoneutral by accident; only the synchronised-AI path was confirmed to pass it.
- The AI-day weather is regional (`weatherForRunDay`), which is appropriate for a herd, but there is no shelter relief applied to fertility heat.

## Evidence

- `src/farmbench/engine/livestock-ration.ts:547`, `:890`
- `src/farmbench/engine/advanced-reproduction.ts:274`
- `src/farmbench/engine/livestock-genetics.ts:914`
- `src/farmbench/engine/livestock-breeding.ts:353`, `:366`
- `src/farmbench/engine/livestock-tick.ts:787`
