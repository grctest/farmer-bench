# Stage 5 — Interaction with the enterprise

Goal: spray effects reach yield/quality from persisted truth.

## Evidence matrix

| Effect | Symbol (file:line) | Evidence |
|---|---|---|
| Pest pressure reduced | `engine/pests.ts` via resistance/efficacy; `lat.md/crops.md:35` | source-verified (existence) |
| Spray damage → yield | `agronomy.ts:1750` `(1 - min(0.5, field.sprayDamage ?? 0))` | source-verified |
| Carryover → soil memory | `agronomy.ts:1752-1760` `soilMemoryYieldFactor` | source-verified |
| Beneficials killed by broad-spectrum | `crop-operations.ts:1047-1076` | source-verified |
| Pollination effects | `engine/bees.ts#pollinationFactor` via `lat.md/crops.md:47` | historical/doc |
| PHI → grade | `crop-completion-harvest.ts:642-666` | source-verified |

## Trace

Completed spray orders are persisted with `effectData`; agronomy and harvest read the persisted field stamps (`sprayDamage`, `herbicideCarryover`, `plantBack...`, `rei`) rather than a caller label.

## Assessment

Effects reach yield and grade through persisted state. Economic attribution per SKU is absent (**CP-02, Medium**). Stage verdict: **partially functional**.
