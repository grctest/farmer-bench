# Freezing line (Freezing) - entity readiness audit

Source-only audit of the single `freezing` value-added processing line. Fixed evidence setup: seed 42, current ruleset, opening scenario `standard` (canonical; the brief's `standard diversified farm` is not a defined scenario id), horizon 365 days. Runtime behaviour is **not re-probed**.

## Verdict

Partially functional -> **Partially functional** (unchanged after re-verification).

- **Technical support: solid.** One registry entry, capital-posted NAV structure with an idempotence guard, real batch minting at 0.97 yield, Night spoilage at 180 days (exercisable within a season), gate parity at every outlet, NAV/persistence durability.
- **Economic result: strongly positive at the register, not runtime-probed.** `sell_product` pays 1,500 ¢/kg against a processing cost of ~483 ¢/kg raw plus raw value, giving a very large margin. `sell_direct` is capped at book value (~518 ¢/kg at an illustrative raw value), and the processing tool redirects freezing output to `sell_direct`.

## Line profile (source)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| capitalCents | 5,600,000 | `value-added-processing.ts:107` | yes |
| capacityKgPerDay | 300 | `value-added-processing.ts:108` | yes |
| yieldRatio | 0.97 | `value-added-processing.ts:111` | yes |
| shelfLifeDays | 180 | `value-added-processing.ts:112` | yes |
| salePriceCentsPerKg | 1,500 | `value-added-processing.ts:126` | yes |
| input | produce (potato, tomato, carrot, onion, cabbage, lettuce, pumpkin, sugar_beet) | `value-added-processing.ts:114-125` | yes |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity and line profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Fully functional (premise drift note) |
| 2 Build and capital | [stage-02-build-capital.md](stage-02-build-capital.md) | Fully functional |
| 3 Batch processing and lot minting | [stage-03-batch-lot-minting.md](stage-03-batch-lot-minting.md) | Fully functional |
| 4 Shelf life and spoilage | [stage-04-shelf-life-spoilage.md](stage-04-shelf-life-spoilage.md) | Fully functional |
| 5 Sale gate and price authority | [stage-05-sale-gate-price.md](stage-05-sale-gate-price.md) | Partially functional |
| 6 Postharvest interaction | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partially functional |
| 7 Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Partially functional |
| 8 Failure modes and recovery | [stage-08-failure-modes.md](stage-08-failure-modes.md) | Partially functional |
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partially functional |

## Findings summary

[findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 2 High, 3 Medium, 6 Low (11 findings). Method and limits: [verification.md](verification.md).

## Enhancement pass

Re-derived from current source (no runtime probe). Original 11 findings: 11 confirmed, 0 corrected, 0 invalidated. New: 3 (NEW-01 Low labour unit, NEW-02 Medium alert outlet, NEW-03 Low status readout).

Enhanced counts: Critical 0 - High 2 - Medium 4 - Low 8 (14 findings).
