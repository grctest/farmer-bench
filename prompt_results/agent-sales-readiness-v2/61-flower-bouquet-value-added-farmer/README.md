# Flower-bouquet-value-added farmer audit (prompt 61)

Narrow lens: bouquets and wreaths as value-added finished goods with a published price, bounded shelf life, preserved source grade and spoilage rejection.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime is *not re-probed* and no observed ledger delta is claimed. Each stage names the probe that would be run, the fixed seed, and the source symbols inspected.

## Verdict

**Works with findings.** The current tree already has the flower-specific wiring the prompt suspected missing: `PROCESSING_LINES` contains `bouquet`, `wreath` and `dried_flowers` with published yields, costs, prices and shelf lives; `process_value_added_batch`, `advanceProcessingNight`, `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate` and the finished-good sale all have live callers; source flower grade is inherited by the output lot; expired lots are written down and refused at sale. The remaining gap is that finished-good outlets skip the shared hold/quarantine/unsound-lot gate.

Severity counts: **0 high, 1 medium, 2 low** (plus 2 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Finishing lines | [stage-02-finishing-lines.md](stage-02-finishing-lines.md) |
| 3 Grade preservation | [stage-03-grade-preservation.md](stage-03-grade-preservation.md) |
| 4 Published price | [stage-04-published-price.md](stage-04-published-price.md) |
| 5 Shelf life and spoilage | [stage-05-shelf-life-spoilage.md](stage-05-shelf-life-spoilage.md) |
| 6 Sale tool | [stage-06-sale-tool.md](stage-06-sale-tool.md) |
| 7 Caller price | [stage-07-caller-price.md](stage-07-caller-price.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/marketing-channels.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/compliance-trade.md#Food safety`, `lat.md/catalog-domains.md#Products, markets, and finance`, `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/flowers.md`. Source roots: `src/farmbench/engine/value-added-processing.ts`, `engine/market-sale-paths.ts`, `engine/food-safety.ts`, `engine/markets.ts`, `tools/registry/{markets,market-channels,value-added-processing}.ts`, `catalog/data/products/`.
