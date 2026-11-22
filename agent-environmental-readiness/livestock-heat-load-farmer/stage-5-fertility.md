# Stage 5 — Fertility

This is the clearest broken seam in the heat-resilience loop. `heatFertilityFactor` and the `tMaxC` input to `conceptionProbability` exist and are documented as live, but **both production callers omit `tMaxC`**, so ambient heat never reaches conception — not in the `breed` AI service and not in the Night reproduction pass. Shade and cooling can protect gains, milk and health, but they cannot protect conception; the fertility half of the persona's edge is cosmetic.

## What works

- `conceptionProbability` (`src/farmbench/engine/livestock-ration.ts:411-441`) accepts an optional `tMaxC` (`:415`) and, when supplied, multiplies semen × detection × tank factor by `heatFertilityFactor(tMaxC)` (`:432-433`). The curve itself is sane: 1 at ≤27 °C down to 0.5 at 38 °C (`heatFertilityFactor`, `:712-716`). [[lat.md/livestock-systems#Advanced reproduction]] [[lat.md/livestock-systems#Nutrition and growth]]
- The Night reproduction pass is genuinely live: `advanceReproductionNight` (`src/farmbench/engine/advanced-reproduction.ts`) is imported at `src/farmbench/engine/labor-system.ts:4` and called in `runNightDomainPasses` at `:547`, which runs on both hired-crew and owner-only farms (`:590-600`). Timed AI resolves a seeded `breeding.conception` draw and sets `breeding.status = 'bred'`. [[lat.md/livestock-systems#Advanced reproduction]]
- The `breed` action is live and settles cash/straws/breeding state: `breedLivestock` in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:209` rolls AI conception on `method: 'ai'` (`:333-414`).

## What is broken or missing for an AI agent

- **Dead heat path in the Night pass.** `advanceReproductionNight` calls `conceptionProbability({ semenSku:'standard', heatDetection:'synchronized' })` with **no `tMaxC`** (`src/farmbench/engine/advanced-reproduction.ts:204-207`). `heatFactor` is therefore always 1 (`livestock-ration.ts:433`) regardless of tMax, and `heatFertilityFactor` is never reached from this path.
- **Dead heat path in the AI service tool.** `breedLivestock` calls `conceptionProbability({ semenSku, heatDetection, nitrogenTankLevelPct: tankLevel })` — again no `tMaxC` (`registry-livestock-husbandry.ts:377-381`). There is no `tMaxC` argument in the tool schema, and the handler has no weather lookup of its own.
- **Natural service bypasses fertility entirely.** `method:'natural'` always settles conception (`registry-livestock-husbandry.ts:333-335`), so an agent cannot even express "keep cows cool to protect conception" as a decision.
- **No observation of fertility heat risk.** `buildObservation` has no heat or conception-risk alert (stage 1); the only breeding alerts are the 14-day calving warning and rebreeding notice (`observe.ts:2028-2052`), not a hot-spell conception warning with `enablingTool: 'manage_livestock'` / `action: 'shelter'`.
- **Dead-code audit note is absent here.** Unlike the tick header, no comment flags the omission; the doc [[lat.md/livestock-systems#Advanced reproduction]] states the Night pass resolves timed AI on the `breeding.conception` stream "using `conceptionProbability`" without noting that the heat input is dropped.

## How to fix

- Thread weather into both callers. In `advanceReproductionNight` (`advanced-reproduction.ts:204`), compute `weatherForRunDay({ seed, climate: state.climate, yearIndex: protocol.aiYearIndex, day: protocol.aiDay })?.tMaxC` and pass `tMaxC` to `conceptionProbability`. In `breedLivestock` (`registry-livestock-husbandry.ts:377`), resolve the same weather from `state.clock` + `context.seed` and pass `tMaxC`; expose an optional `tMaxC`/`forecastHot` argument only as an override, never as a caller-supplied probability.
- Add a `heatFertilityFactor` term to natural-service conception too (currently unconditional success), or document that the persona must use AI to have any heat-sensitive fertility.
- Surface a `conceptionHeatRisk` alert in `buildObservation` with `enablingTool: 'manage_livestock'` and `action: 'shelter'` when tMax > 27 °C and a breedable/open herd exists, so protection can precede the service.
- Add seeded tests: a 37 °C day must lower AI conception probability vs a 22 °C day; a timed AI resolved at tMax 37 °C must be less likely to set `breeding.status='bred'` than the same draw at 22 °C.

## Evidence

Source-verified: `livestock-ration.ts:411-441,712-716`; `advanced-reproduction.ts:11,204-207`; `labor-system.ts:4,547,590-600`; `tools/livestock/registry-livestock-husbandry.ts:209,333-414` (call at `:377-381`); `observe.ts:2028-2052`. No live provider used; runtime probe blocked by EIO. See folder README.
