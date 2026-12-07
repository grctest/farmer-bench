# Stage 1 - Identity and discovery of the enterprise result

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Flower crops | `cut_flowers` (12,000 bunch/ac, 650c/bunch), `sunflower_flowers` (5,400 bunch/ac, 900c/bunch) | `catalog/data/crops/cut_flowers.json:41-48`; `sunflower_flowers.json:40-47` | source-verified |
| Gross revenue | `yield_ceiling.quantity * base_price` because yield unit `bunch` equals price unit `bunch` | `catalog/economics.ts:61-80` | source-verified |
| Seed cost | `seed-<crop>` SKU, or 10%-of-gross when on the one-cent floor | `catalog/economics.ts:89-120`, `:28` | source-verified |
| Nitrogen cost | 130 lb/ac (`cut`) x fertilizer-N price | `catalog/economics.ts:123-137`; crop JSON `:42` | source-verified |
| Indicators | `cropEconomicIndicators` combines gross, seed, N, margin, break-even, seed share | `catalog/economics.ts:167-200` | source-verified |
| Provenance | `provenanceGaps` reports all estimate/low fields for both crops | `catalog/economics.ts:203-216`; crop JSON `:53-61` | source-verified |
| Enterprise budget | `flowerEnterpriseBudget` / `flowerEnterpriseObservation` | `engine/flower-enterprise.ts:582-699` | source-verified |
| Tool | `get_flower_enterprise_budget` | `tools/registry/diversification.ts:561-596` | source-verified |

## Trace

The two crops are not collapsed into an oilseed reference: they have their own bunch yield and bunch price, and `grossRevenueCentsPerAcre` returns a bunch-basis value (7,800,000c/ac for cut flowers, 4,860,000c/ac for sunflowers). Provenance is declared (all fields estimate/low), so the indicator is honest about being provisional. `cropEconomicIndicators.variableCostCentsPerAcre` is only seed + nitrogen (`economics.ts:175-178`) - it is a gross indicator, not a net margin. The dated "no flower enterprise" premise in the prompt is stale: bunch crops, grades and florist channels exist.

## Verdict

**Partially functional.** Enterprise discovery exists on a bunch basis with declared provenance; the indicator is not a net-margin budget.
