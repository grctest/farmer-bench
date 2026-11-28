# Stage 4: Copper safety — colostrum-and-neonatal farmer

## Stage verdict

Fully functional (source-verified); prior CN-C closed.

## Scope

Sheep dosing from `mineral-mix` versus `sheep-mineral`, toxicity outcomes, vet cost, deaths, disease introduction and withdrawal gates.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `assess_copper_risk` read-only action registered | source-verified |
| Reachable | Sheep/copper seam | source-verified |
| Executed | `assessCopperPoisoning`/`applyCopperPoisoning` live | source-verified |
| Effective | `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28`, `withdrawalTicks = 112`; health/death outcomes | source-verified |
| Observable | Copper risk readout published | source-verified |
| Settled | Vet cost/withdrawal persisted and gate sale | source-verified |
| Repeatable | Withdrawal ticks counted down | source-verified |

## Positive path

A sheep-safe product avoids toxicity; a copper-mix dose triggers a bounded withdrawal that blocks the affected product.

## Negative / guard path

Read-only `assess_copper_risk` does not itself poison; withdrawal gates at `livestockSaleGate`/`matchingWithdrawalActive`.

## Exact source citations

- src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk#assessCopperPoisoning#applyCopperPoisoning#COPPER_TOXICITY_WITHDRAWAL_DAYS
- src/farmbench/engine/livestock-health.ts#recordTreatment#withdrawalTicksRemaining
- src/farmbench/engine/food-safety.ts#matchingWithdrawalActive; src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
