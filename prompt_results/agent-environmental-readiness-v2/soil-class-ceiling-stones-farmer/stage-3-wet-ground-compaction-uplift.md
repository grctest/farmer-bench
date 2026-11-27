# Stage 3 — Wet-ground compaction uplift

**Question:** does working wet soil raise compaction and drag yield? **Verdict: broken — the wet amplifier is unreachable because callers pass static saturation instead of dynamic WFPS.**

## Design intent
`lat.md/enterprise-economics.md#Varieties and soil grading` says `compactionUplift` prices heavy implements and high tyre pressure, with controlled traffic halving the uplift; `lat.md/land-water.md#Drainage` and `lat.md/weather.md#Work windows` make wet ground a real constraint.

## What works
- `compactionUplift` implements the intended curve: weight and pressure terms scale up when `wetness > 0.85`, and a `trafficLaneId` halves the result (`src/farmbench/engine/soil-grading.ts:93-119`). It explicitly accepts a `waterFilledPoreSpace` parameter documented as "live dynamic WFPS; falls back to static saturation" (`:98-103`).
- `compactionYieldFactor` drags yield up to 25% (`src/farmbench/engine/soil-grading.ts:125-130`), and compaction is priced in NAV (`src/farmbench/engine/scoring.ts:311`).
- `compactionUplift` is called from two live paths: planting settlement (`src/farmbench/engine/crop-completion.ts:680-711`) and tillage (`src/farmbench/engine/crop-operations.ts:1091-1105`), using machine physics or configured implement weight/pressure.

## What is broken for an AI agent
- **Both callers pass `saturation: field.soil.saturation` and never pass `waterFilledPoreSpace`** (`crop-completion.ts:704`; `crop-operations.ts:1097`). Saturation is a static texture constant 0.24–0.51 (`src/farmbench/engine/soil.ts:101-144`), so `wetness > 0.85` is always false and the wet-branch multipliers never apply. The adjacent hard-coded `field.soil.saturation > 0.85 ? 0.15 : 0` terms (`crop-completion.ts:709`, `crop-operations.ts:1099-1102`) are likewise dead.
- Probe WFPS peaks 0.348 on seed 1, but that value is never supplied even if it were high enough.
- Result: working wet ground costs the same compaction as working dry ground; the persona's core "avoid working wet ground" decision has no yield consequence.

## How to fix
1. In both callers, pass `waterFilledPoreSpace: waterFilledPoreSpace(field.soil)` (or the pre-drain WFPS from the tick) alongside `saturation`, and replace the static `field.soil.saturation > 0.85` checks with the same dynamic value.
2. Make the threshold reachable when the wet gates in stages 2–3 of the texture/flood audits are fixed; add a seeded test where a wet-pass order on a rain-soaked field raises `field.compaction` and lowers settled yield versus a dry control, and a NAV counterfactual for careful vs wet-worked ground.
