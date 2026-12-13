# Butter processing line (Butter) - entity readiness audit

Source-only audit of the single `butter` value-added processing line in FarmBench. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**.

Persona record (declared, not executed - no dispatcher probe was authorised): seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` single-enterprise farm with the butter line owned and one raw milk lot on hand, horizon one 365-day crop year (Year 0, days 1-365, four phases/day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: supported end to end, with defects.** Registered once, buildable with capital and an idempotence guard, real batch minting, Night spoilage, shared sale gate, NAV once, invariants and persistence. Open defects are in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: not viable at the published register under the stated labour unit.** Per kg of raw milk (42c/lb = 92.594c/kg), revenue is 427.5c (0.045 x 9,500c) against 577.594c of input + labour + energy: **-150.09c per kg of milk** (-3,335.4c per kg of butter; break-even price 12,835.4c/kg vs 9,500c published). Because of the labour unit defect (BL-01) the shipped charge is 3.75c/kg, which flips the arithmetic to +71.16c/kg. Capital 4,500,000c. Source-derived arithmetic only.

## Line profile (source-verified)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| kind id | `butter` | `value-added-processing.ts:70` | yes |
| capitalCents | 4,500,000 | `:72` | yes |
| capacityKgPerDay | 180 | `:73` | yes |
| labourMinutesPerKg | 9 | `:74` | yes |
| energyCentsPerKg | 260 | `:75` | yes |
| yieldRatio | 0.045 | `:76` | yes |
| shelfLifeDays | 45 | `:77` | yes |
| grade | `artisan` | `:78` | not in `GRADE_DISCOUNTS` (BL-03) |
| input | `milk` | `:79-80` | yes |
| salePriceCentsPerKg | 9,500 | `:81` | yes |

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity and line profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Present |
| 2 Build and capital | [stage-02-build-capital.md](stage-02-build-capital.md) | Present |
| 3 Batch processing and lot minting | [stage-03-batch-lot-minting.md](stage-03-batch-lot-minting.md) | Present, with idempotency gap |
| 4 Shelf life and spoilage | [stage-04-shelf-life-spoilage.md](stage-04-shelf-life-spoilage.md) | Present |
| 5 Sale gate and price authority | [stage-05-sale-gate-price.md](stage-05-sale-gate-price.md) | Partial (outlet price disparity) |
| 6 Postharvest interaction | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partial (quality not propagated) |
| 7 Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Present, with readout gaps |
| 8 Failure modes and recovery | [stage-08-failure-modes.md](stage-08-failure-modes.md) | Partial |
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partial (economics) |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | BL-01, BL-02 |
| Medium | 6 | BL-03, BL-04, BL-05, BL-06, BL-07, BL-12 |
| Low | 4 | BL-08, BL-09, BL-10, BL-11 |

## Key source locations

- Engine: `src/farmbench/engine/value-added-processing.ts` (profile `:70-82`; `buildProcessingLine` `:647-721`; `processValueAddedBatch` `:724-1019`; `advanceProcessingNight` `:1029-1138`; gates `:207-215`, `:533-574`).
- Tools: `src/farmbench/tools/registry/value-added-processing.ts` (`build_processing_line` 144.2, `process_value_added_batch` 145.2, `get_value_added_status` 146.2, `dispose_expired_finished_good` 146.3).
- Sale outlets: `market-channels.ts#sell_direct`, `markets.ts#sell_product`, `market-system.ts`, `community.ts`.
- Night: `src/farmbench/engine/labor-system.ts:546`.
- NAV: `src/farmbench/engine/scoring.ts:824-831`.
- Invariants: `src/farmbench/engine/state/invariants.ts:152` -> `invariants-extra.ts:941`.
