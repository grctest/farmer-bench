# Butter processing line (Butter) - entity readiness audit

Source-only audit of the single `butter` value-added processing line. Fixed evidence setup: seed 42, current ruleset, opening scenario `standard` (canonical; the brief's `standard diversified farm` is not a defined scenario id), horizon 365 days. Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support: solid.** One registry entry, capital-posted NAV structure with an idempotence guard, real batch minting at 0.045 yield, Night spoilage at 45 days, gate parity at every outlet, NAV/persistence durability.
- **Economic result: mixed / not runtime-probed.** `sell_product` pays the 9,500 ¢/kg register; `sell_direct` caps the payable price at book value (~7,919 ¢/kg at the catalog milk value of 42 ¢/lb), so the direct outlet under-realises the register. The margin is positive but thin because butter's low yield is offset by expensive milk.

## Enhancement pass

Re-verified every finding against current source (seed 42, `standard` opening, 365-day horizon; runtime not re-probed): **7 confirmed, 2 corrected, 0 invalidated, 2 new** (NEW-01 Medium labour-rate unit mismatch, NEW-02 Low wrong enabling tool at `sell_direct`). F-BUTTER-02 gained a scope correction (the finished-good branch never reads `lotId`), F-BUTTER-08 a description correction (the failure is a `VALIDATION_ERROR`, not silent). Details: [findings-and-fixes.md](findings-and-fixes.md#Enhancement pass summary), [verification.md](verification.md#Enhancement pass).

## Line profile (source)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| capitalCents | 4,500,000 | `value-added-processing.ts:70` | yes |
| capacityKgPerDay | 180 | `value-added-processing.ts:71` | yes |
| yieldRatio | 0.045 | `value-added-processing.ts:74` | yes |
| shelfLifeDays | 45 | `value-added-processing.ts:75` | yes |
| salePriceCentsPerKg | 9,500 | `value-added-processing.ts:80` | yes |
| input | milk | `value-added-processing.ts:78-79` | yes |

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

[findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 1 High, 2 Medium, 5 Low (8 original findings; +2 new in the enhancement pass: 1 Medium, 1 Low). Method and limits: [verification.md](verification.md).
