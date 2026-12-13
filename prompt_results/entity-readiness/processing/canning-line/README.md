# Canning processing line (Canning) - entity readiness audit

Source-only audit of the single `canning` value-added processing line in FarmBench. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**.

Persona record (declared, not executed - no dispatcher probe was authorised): seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` single-enterprise farm with the canning line owned and one raw produce lot on hand, horizon one 365-day crop year (Year 0, days 1-365, four phases/day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: supported end to end, with defects.** Registered once, buildable with capital and an idempotence guard, real batch minting, Night spoilage at 365 days, shared sale gate, NAV once, invariants and persistence. The material defects are the graded-lot laundering intake (CN-03) and the direct-outlet book cap (CN-02).
- **Economic result: positive at `sell_product`, exactly zero margin at `sell_direct`.** Per kg of raw potato (1,200c/cwt = 26.455c/kg), 0.9 yield at 1,200c/kg pays 1,080c against 686.455c of input + labour (as named) + energy: **+393.55c per kg of raw produce** (+437.27c per kg canned, +94,451c/day at 240 kg). At the shipped labour charge it is +737.71c/kg (+177,051c/day). Capital 3,200,000c. The direct outlet pays `min(book, quote)` = book, i.e. zero margin. Source-derived arithmetic only.

## Line profile (source-verified)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| kind id | `canning` | `value-added-processing.ts:83` | yes |
| capitalCents | 3,200,000 | `:85` | yes |
| capacityKgPerDay | 240 | `:86` | yes |
| labourMinutesPerKg | 14 | `:87` | yes |
| energyCentsPerKg | 310 | `:88` | yes |
| yieldRatio | 0.9 | `:89` | yes |
| shelfLifeDays | 365 | `:90` | yes |
| grade | `preserved` | `:91` | not in `GRADE_DISCOUNTS` (CN-04) |
| input | `produce` (+ potato, tomato, carrot, onion, cabbage, lettuce, pumpkin, sugar_beet) | `:92-103` | yes |
| salePriceCentsPerKg | 1,200 | `:104` | yes |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity and line profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Present |
| 2 Build and capital | [stage-02-build-capital.md](stage-02-build-capital.md) | Present |
| 3 Batch processing and lot minting | [stage-03-batch-lot-minting.md](stage-03-batch-lot-minting.md) | Present, with intake-laundering and idempotency gaps |
| 4 Shelf life and spoilage | [stage-04-shelf-life-spoilage.md](stage-04-shelf-life-spoilage.md) | Present |
| 5 Sale gate and price authority | [stage-05-sale-gate-price.md](stage-05-sale-gate-price.md) | Partial (outlet price disparity) |
| 6 Postharvest interaction | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partial (quality not propagated; expired graded lots accepted) |
| 7 Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Present, with readout gaps |
| 8 Failure modes and recovery | [stage-08-failure-modes.md](stage-08-failure-modes.md) | Partial |
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partial (outlet-dependent economics) |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | CN-01, CN-02, CN-03 |
| Medium | 6 | CN-04, CN-05, CN-06, CN-07, CN-08, CN-12 |
| Low | 3 | CN-09, CN-10, CN-11 |

## Key source locations

- Engine: `src/farmbench/engine/value-added-processing.ts` (profile `:83-105`; gates and Night as in the sibling dairy audits).
- Tools: `src/farmbench/tools/registry/value-added-processing.ts` (144.2, 145.2, 146.2, 146.3).
- Sale outlets: `market-channels.ts#sell_direct`, `markets.ts#sell_product`.
- Postharvest: `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `#processHarvestLot`, `#advancePostharvestNight`, `#disposeExpiredGradedLot`.
- Night: `src/farmbench/engine/labor-system.ts:546-547`.
- NAV/invariants: `scoring.ts:824-831`, `invariants-extra.ts:941`.
