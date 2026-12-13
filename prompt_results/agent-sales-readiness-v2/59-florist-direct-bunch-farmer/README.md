# Florist-direct-bunch farmer audit (prompt 59)

Narrow lens: a standing-priced florist direct channel that buys daily bunch capacity at accepted grades, deducts bunching labour and rejects caller prices.

Source-only run per `_rerun/RULES.md`: no app, dispatcher probe or model provider was executed. Runtime is *not re-probed*, and no observed ledger delta is claimed. Every stage cites the probe that would be run, the fixed seed, and the source symbols actually inspected.

## Verdict

**Works with one high finding.** The current tree does have the flower-specific wiring the prompt suspected missing: `markets.json` carries `florist_direct` (cut_flowers/sunflower_flowers, bunch unit, florist_a/b/c grades, 18% premium, 2,400 bunches/day, 2 labour min/bunch) and `flower_cull`; `sell_direct` calls `directSalePriceCents`, `directCapacityRemaining`, `directLabourCostCents`, `directDeliveryOutcome` and `directStandingDelta`; capacity overruns are refused; labour is posted to cash; standing is state-derived and feeds the next premium. The high finding is that a caller-named `lotId` bypasses the accepted-grade filter, so a cull/off-grade bunch can settle at the florist channel.

Severity counts: **1 high, 2 medium, 2 low** (plus 1 informational).

## Stage documents

| Stage | Document |
| --- | --- |
| 1 Orientation | [stage-01-orientation.md](stage-01-orientation.md) |
| 2 Accepted grades | [stage-02-accepted-grades.md](stage-02-accepted-grades.md) |
| 3 Standing premium | [stage-03-standing-premium.md](stage-03-standing-premium.md) |
| 4 Daily bunch capacity | [stage-04-daily-capacity.md](stage-04-daily-capacity.md) |
| 5 Bunching labour | [stage-05-bunching-labour.md](stage-05-bunching-labour.md) |
| 6 Standing feedback | [stage-06-standing-feedback.md](stage-06-standing-feedback.md) |
| 7 Catalog and tool wiring | [stage-07-catalog-tool-wiring.md](stage-07-catalog-tool-wiring.md) |
| 8 Settlement and evidence | [stage-08-settlement-evidence.md](stage-08-settlement-evidence.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Grounding

Design docs: `README.md`, `lat.md/marketing-channels.md#Direct channels`, `lat.md/flowers.md` (catalog identity and units, channel definitions), `lat.md/catalog-domains.md`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/compliance-trade.md#Certifications`, `lat.md/crops.md#Yield and harvest`, `lat.md/enterprise-economics.md#Chains and sale paths`. Source roots: `src/farmbench/engine/direct-channels.ts`, `tools/registry/market-channels.ts`, `engine/market-sale-paths.ts`, `engine/markets.ts`, `engine/flower-contract.ts`, `engine/flower-quality.ts`, `engine/buyer-standing.ts`, `catalog/data/markets/markets.json`.
