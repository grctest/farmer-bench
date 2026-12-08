# Cheese processing line (Cheese) - entity readiness audit

Source-only audit of the single `cheese` value-added processing line in FarmBench. Fixed evidence setup: seed 42, current ruleset, opening scenario `standard` (canonical; there is no `standard diversified farm` scenario id in `src/farmbench/engine/state/opening-scenarios.ts`), horizon 365 days. Runtime behaviour is **not re-probed** (no dispatcher probe was authorised; no `bun`/network allowed).

## Verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support: solid.** The line is registered once, provider-visible, buildable with capital and an idempotence guard, feeds a real batch that mints a bounded finished lot, ages and spoils on the Night pass, is gated and settled at every sale outlet, contributes to NAV once, and persists across ticks and the year boundary.
- **Economic result: mixed / not runtime-probed.** Selling through `sell_product` realises the published register price and a positive per-day margin; selling the same finished lot through `sell_direct` is capped at the lot's book value, so the advertised 8,500 ¢/kg register is not reachable on the direct channel. The two outlets do not pay the same price for the same lot.

## Enhancement pass

Re-verified every finding against current source (seed 42, `standard` opening, 365-day horizon; runtime not re-probed): **7 confirmed, 2 corrected, 0 invalidated, 1 new** (NEW-01 Medium labour-rate unit mismatch). F-CHEESE-02 gained a scope correction (no `lotId` support; `sell_direct` shares first-lot blocking), F-CHEESE-08 a description correction (`VALIDATION_ERROR`, not silent). Details: [findings-and-fixes.md](findings-and-fixes.md#Enhancement pass summary), [verification.md](verification.md#Enhancement pass).

## Line profile (source)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| capitalCents | 9,000,000 | `value-added-processing.ts:58` | yes |
| capacityKgPerDay | 120 | `value-added-processing.ts:59` | yes |
| yieldRatio | 0.11 | `value-added-processing.ts:62` | yes |
| shelfLifeDays | 60 | `value-added-processing.ts:63` | yes |
| salePriceCentsPerKg | 8,500 | `value-added-processing.ts:67` | yes |
| input | milk | `value-added-processing.ts:65-66` | yes |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity and line profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Fully functional (with premise drift note) |
| 2 Build and capital | [stage-02-build-capital.md](stage-02-build-capital.md) | Fully functional |
| 3 Batch processing and lot minting | [stage-03-batch-lot-minting.md](stage-03-batch-lot-minting.md) | Fully functional |
| 4 Shelf life and spoilage | [stage-04-shelf-life-spoilage.md](stage-04-shelf-life-spoilage.md) | Fully functional |
| 5 Sale gate and price authority | [stage-05-sale-gate-price.md](stage-05-sale-gate-price.md) | Partially functional |
| 6 Postharvest interaction | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partially functional |
| 7 Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Partially functional |
| 8 Failure modes and recovery | [stage-08-failure-modes.md](stage-08-failure-modes.md) | Partially functional |
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partially functional |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 1 High, 2 Medium, 5 Low (8 original findings; +1 new Medium in the enhancement pass). Method, evidence classes and limits are in [verification.md](verification.md).
