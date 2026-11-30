# Stage 3 — Beta-shaped uptake over thermal time

## What the agent needs

Demand curves must draw from real pools on a beta shape over GDD so the agent can time applications to sensitive windows.

## What works

- `cropUptakeShapes` and `cumulativeBetaUptake` (`src/farmbench/engine/nutrient-demand.ts:407,617`) provide per-nutrient beta curves; `nutrientUptakeProfile` exposes `betaPeakRelativeThermalTime` per nutrient. [runtime-probed] Corn at 400/1000 GDD peaks at 0.625 (N), 0.75 (P), 0.4 (K). [source-verified]
- `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:187-280`) computes demand for `[gddAccrued, gddAccrued+gddIncrement]`, applies nitrogen fixation, caps uptake by available pool and debits the pool through `applyNutrientFlux`. [source-verified]
- The agronomy tick calls it each day with the stand's GDD increment (`src/farmbench/engine/agronomy.ts`), so staged demand is live, not cosmetic. [source-verified]
- Docs: `lat.md/nutrient-herd-detail.md#Uptake shapes`, `lat.md/crops.md#Crops and soil#Crop development`. [source-verified]

## What is broken or missing

- **N-02 (Medium):** organic-matter mineralization is credited to plant-available N (`src/farmbench/engine/crop-nutrients.ts:245-250`, `Math.max(0, OM−3) × 0.125`) but is never debited from a pool. The code comment at `:259-261` acknowledges the mismatch and caps the pool debit at `min(uptake, pool)`. This is a free N source that can mask depletion; it is a provisional credit, not a closed mass balance. [source-verified]

## How to fix

Route mineralized N through `applyNutrientFlux` as an explicit `applied.nitrogenKgHa` entry (or subtract it from `potential` only after the pool credit is posted), and add a mass-balance band test with OM > 3%.

## Renewal (current source)

Stage is fully functional: `cropUptakeShapes`/`cumulativeBetaUptake` (`nutrient-demand.ts`) feed `applyCropNutrientUptake` (`crop-nutrients.ts:187-280`) each agronomy tick, with pool debits via `applyNutrientFlux`. The former unaccounted OM mineralization credit is no longer present, so the staged uptake mass balance closes.
