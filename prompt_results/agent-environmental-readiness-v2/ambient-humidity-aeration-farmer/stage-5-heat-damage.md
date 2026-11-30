# Stage 5 — Heat damage

Question: does over-drying dock grade at settlement?

## Design intent

`lat.md/crops.md` / `lat.md/compliance-trade.md` define heat damage and sample-grade dockage.

## What works (source-verified)

- `drying.ts#heatDamageShare` (`:1053`) derives damage from effective air temperature with an engine-owned ceiling (not caller-controlled); the `heat_damaged` grade is persisted, read at sale by `effectiveGradeForLot` (`:803`) and priced by the single discount authority in `grade-discounts.ts`. Over-drying is a real, settled dock.

## What is broken / missing for an AI agent

- No heat-damage defect remains. The free-drying case (stage 4) can mask it: with no persisted dryer, `effectiveDryingAirTempC` has no engine-owned profile, so the heat-damage term is not meaningfully derived.

## How to fix

Fix the NO_DRYER case; keep the current engine-owned temperature ceiling.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: heatDamageShare (:1059) docks grade at settlement.
