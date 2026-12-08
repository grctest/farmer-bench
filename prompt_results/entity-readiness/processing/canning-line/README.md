# Canning line (Canning) - entity readiness audit

Source-only audit of the single `canning` value-added processing line. Fixed evidence setup: seed 42, current ruleset, opening scenario `standard` (canonical; the brief's `standard diversified farm` is not a defined scenario id), horizon 365 days. Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support: solid.** One registry entry, capital-posted NAV structure with an idempotence guard, real batch minting at 0.9 yield, Night ageing, gate parity at every outlet, NAV/persistence durability. The 365-day shelf life means the spoilage path is not exercised inside a single 365-day season.
- **Economic result: strongly positive at the register, not runtime-probed.** `sell_product` pays 1,200 ¢/kg against a processing cost of roughly 316 ¢/kg raw plus a modest raw-produce value, giving a very large per-day margin and a short payback. `sell_direct` is again capped at book value, and the processing tool redirects canning output to `sell_direct`, i.e. to the lower-paying outlet.

## Enhancement pass

Re-verified every finding against current source (seed 42, `standard` opening, 365-day horizon; runtime not re-probed): **10 confirmed, 2 corrected, 0 invalidated, 1 new** (NEW-01 Medium labour-rate unit mismatch, which also lowers the F-CANNING-02 margin when fixed). F-CANNING-04 gained a scope correction (no `lotId` support; `sell_direct` shares first-lot blocking), F-CANNING-10 a description correction (`VALIDATION_ERROR`, not silent). Details: [findings-and-fixes.md](findings-and-fixes.md#Enhancement pass summary), [verification.md](verification.md#Enhancement pass).

## Line profile (source)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| capitalCents | 3,200,000 | `value-added-processing.ts:84` | yes |
| capacityKgPerDay | 240 | `value-added-processing.ts:85` | yes |
| yieldRatio | 0.9 | `value-added-processing.ts:88` | yes |
| shelfLifeDays | 365 | `value-added-processing.ts:89` | yes |
| salePriceCentsPerKg | 1,200 | `value-added-processing.ts:103` | yes |
| input | produce (potato, tomato, carrot, onion, cabbage, lettuce, pumpkin, sugar_beet) | `value-added-processing.ts:91-102` | yes |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity and line profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Fully functional (premise drift note) |
| 2 Build and capital | [stage-02-build-capital.md](stage-02-build-capital.md) | Fully functional |
| 3 Batch processing and lot minting | [stage-03-batch-lot-minting.md](stage-03-batch-lot-minting.md) | Fully functional |
| 4 Shelf life and spoilage | [stage-04-shelf-life-spoilage.md](stage-04-shelf-life-spoilage.md) | Functional, path unexercised in one season |
| 5 Sale gate and price authority | [stage-05-sale-gate-price.md](stage-05-sale-gate-price.md) | Partially functional |
| 6 Postharvest interaction | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partially functional |
| 7 Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Partially functional |
| 8 Failure modes and recovery | [stage-08-failure-modes.md](stage-08-failure-modes.md) | Partially functional |
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partially functional |

## Findings summary

[findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 2 High, 3 Medium, 7 Low (12 original findings; +1 new Medium in the enhancement pass). Method and limits: [verification.md](verification.md).
