# Postharvest lines (Postharvest) - entity readiness audit

Source-only audit of the `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` post-harvest chain (plus the sibling `flower_grading` bench where the same engine code is shared) in FarmBench. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**.

Persona record (declared, not executed - no dispatcher probe was authorised): seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` single-enterprise farm with one post-harvest line owned and one raw produce lot on hand, horizon one 365-day crop year (Year 0, days 1-365, four phases/day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: supported end to end, with defects.** Build (capital, NAV structure, per-kind idempotence), bounded daily capacity, real graded-lot minting with trim loss and a grade premium, a dated 7-day graded shelf life settled at Night, disposal, observation and invariants all exist. The material defects are the outlet gap for expired graded lots (PH-01) and the graded-to-value-added laundering path (PH-03).
- **Economic result: negative for every catalog produce crop at the stated labour rate.** The value premium is a percentage of lot value while labour is a fixed per-kg charge. With `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` taken at face value, wash/pack costs 24c/kg + 1c energy against an 18% premium: break-even input value 143.2c/kg, versus potato 26.455c/kg, pumpkin 8.818c/kg and sugar beet 4.8c/kg. Only high-value produce clears it. As shipped the `/60` labour defect (PH-02) masks this. Source-derived arithmetic only.

## Scope facts (source-verified)

| Fact | Value | Source |
|---|---|---|
| Line cap | `MAX_POSTHARVEST_LINES = 8` | `postharvest.ts:160` |
| Processing (capacity) window | `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` | `postharvest.ts:167` |
| Retained day keys | `POSTHARVEST_MAX_RETAINED_DAY_KEYS = 3` | `postharvest.ts:177` |
| Graded shelf life | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` | `postharvest.ts:185` |
| Labour rate | `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` | `postharvest.ts:193` |
| Lines | wash_pack 1.2M/4,000 kg; hydro_cooler 900k/6,000; forced_air_cooler 700k/5,000; grader_sizer 500k/8,000; flower_grading 350k/300 | `postharvest.ts:45-102` |

The processing window and the graded shelf life are two different 7-day concepts: the window bounds how long the per-day capacity ledger is retained, the shelf life is stamped on each graded lot.

## Stage documents

| Stage | Document | Stage verdict |
|---|---|---|
| 1 Identity and line profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Present |
| 2 Build and capital | [stage-02-build-capital.md](stage-02-build-capital.md) | Present |
| 3 Batch processing and lot minting | [stage-03-batch-lot-minting.md](stage-03-batch-lot-minting.md) | Present, with intake gaps |
| 4 Shelf life and spoilage | [stage-04-shelf-life-spoilage.md](stage-04-shelf-life-spoilage.md) | Present |
| 5 Sale gate and price authority | [stage-05-sale-gate-price.md](stage-05-sale-gate-price.md) | Partial (gate missing at spot/elevator) |
| 6 Postharvest interaction | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partial (quality reaches grade; expiry does not gate intake) |
| 7 Observation and alerts | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) | Present |
| 8 Failure modes and recovery | [stage-08-failure-modes.md](stage-08-failure-modes.md) | Partial |
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partial (economics) |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | PH-01, PH-02, PH-03 |
| Medium | 4 | PH-04, PH-05, PH-06, PH-11 |
| Low | 4 | PH-07, PH-08, PH-09, PH-10 |

## Key source locations

- Engine: `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES` `:45-102`, `MAX_POSTHARVEST_LINES` `:160`, window `:167`, shelf life `:185`, labour `:193`, `buildPostharvestLine` `:355-429`, `processHarvestLot` `:427-663`, `advancePostharvestNight` `:676-742`, `disposeExpiredGradedLot` `:745-824`).
- Tools: `src/farmbench/tools/registry/crop-animal-expansion.ts` (`build_postharvest_line` 141, `process_harvest_lot` 142, `get_postharvest_status` 143), `src/farmbench/tools/registry/value-added-processing.ts#dispose_expired_finished_good`.
- Night: `src/farmbench/engine/labor-system.ts:547`.
- Sale gates: `market-channels.ts#sell_direct`, `community.ts`, `value-added-processing.ts#gradedLotSaleGate`.
- NAV/invariants: `scoring.ts:824-831`, `invariants-extra.ts:2137-2225`.
