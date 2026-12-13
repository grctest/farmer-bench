# Cheese processing line (Cheese) - entity readiness audit

Source-only audit of the single `cheese` value-added processing line in FarmBench. Evidence classes: **source-verified** (read from current source), **committed-artifact** (committed tests/docs read but not run), **runtime-probed** (none in this audit), **historical** (prior reports, used only for context).

Persona record (declared, not executed - no dispatcher probe was authorised): fixed seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` single-enterprise farm with the cheese line owned and one raw milk lot on hand, horizon one 365-day crop year (Year 0, days 1-365, four phases per day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: supported end to end, with defects.** The line is registered once and provider-visible, buildable with capital and an idempotence guard, feeds a real batch that mints a bounded finished lot, ages and spoils on the Night pass, is gated at every sale outlet, contributes to NAV once, and persists across ticks and the year boundary. Open defects are listed in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result: not viable at the published register under the constant's stated unit; positive only because labour is under-charged 60x.** Per kg of raw milk at the catalog milk price (42c/lb = 92.594c/kg), the cheese register pays 935c (0.11 x 8,500c) against 962.594c of input + labour + energy: **-27.59c per kg of milk** (-250.85c per kg of cheese; break-even finished price 8,750.9c/kg vs the published 8,500c/kg). Because `processValueAddedBatch` divides the per-minute labour rate by 60 (finding CL-01), the shipped charge is 7.5c/kg instead of 450c/kg, which flips the same arithmetic to +414.9c/kg of milk. Capital is 9,000,000c. Neither figure is a runtime result.

## Line profile (source-verified)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| kind id | `cheese` | `value-added-processing.ts:57` | yes |
| capitalCents | 9,000,000 | `value-added-processing.ts:59` | yes |
| capacityKgPerDay | 120 | `value-added-processing.ts:60` | yes |
| labourMinutesPerKg | 18 | `value-added-processing.ts:61` | yes |
| energyCentsPerKg | 420 | `value-added-processing.ts:62` | yes |
| yieldRatio | 0.11 | `value-added-processing.ts:63` | yes |
| shelfLifeDays | 60 | `value-added-processing.ts:64` | yes |
| grade | `artisan` | `value-added-processing.ts:65` | not in `GRADE_DISCOUNTS` (CL-03) |
| input | `milk` | `value-added-processing.ts:66-67` | yes |
| salePriceCentsPerKg | 8,500 | `value-added-processing.ts:68` | yes |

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
| High | 2 | CL-01, CL-02 |
| Medium | 6 | CL-03, CL-04, CL-05, CL-06, CL-07, CL-12 |
| Low | 4 | CL-08, CL-09, CL-10, CL-11 |

## Key source locations

- Engine: `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`, `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`, `disposeExpiredFinishedGood`).
- Tools: `src/farmbench/tools/registry/value-added-processing.ts` (`build_processing_line` 144.2, `process_value_added_batch` 145.2, `get_value_added_status` 146.2, `dispose_expired_finished_good` 146.3).
- Sale outlets: `src/farmbench/tools/registry/market-channels.ts#sell_direct`, `src/farmbench/tools/registry/markets.ts#sell_product`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/community.ts`.
- Night caller: `src/farmbench/engine/labor-system.ts:546` (`advanceProcessingNight`).
- NAV: `src/farmbench/engine/scoring.ts:824-831` (structures bucket).
- Invariants: `src/farmbench/engine/state/invariants.ts:152` -> `src/farmbench/engine/state/invariants-extra.ts:941` (`assertValueAddedState`).
