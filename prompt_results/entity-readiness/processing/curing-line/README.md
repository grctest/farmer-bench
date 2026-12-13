# Curing processing line (Curing) - entity readiness audit

Source-only audit of the single `curing` value-added processing line in FarmBench. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**.

Persona record (declared, not executed - no dispatcher probe was authorised): seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` single-enterprise farm with the curing line owned and one raw meat lot on hand, horizon one 365-day crop year (Year 0, days 1-365, four phases/day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: supported end to end, with defects.** Registered once, buildable with capital and an idempotence guard, real batch minting, Night spoilage at 90 days with a cure-deadline notice, shared sale gate, NAV once, invariants and persistence. The material defect is the direct-outlet book cap (CU-02); labour is under-charged 60x (CU-01).
- **Economic result: positive at `sell_product`, exactly zero margin at `sell_direct`.** Per kg of raw pork (75c/lb = 165.347c/kg), 0.72 yield at 3,000c/kg pays 2,160c against 1,255.347c of input + labour (as named) + energy: **+904.65c per kg of raw meat** (+1,256.46c per kg cured, +81,419c/day at 90 kg). At the shipped labour charge: +1,445.49c/kg (+130,094c/day). Capital 6,800,000c. Source-derived arithmetic only.

## Line profile (source-verified)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| kind id | `curing` | `value-added-processing.ts:129` | yes |
| capitalCents | 6,800,000 | `:131` | yes |
| capacityKgPerDay | 90 | `:132` | yes |
| labourMinutesPerKg | 22 | `:133` | yes |
| energyCentsPerKg | 540 | `:134` | yes |
| yieldRatio | 0.72 | `:135` | yes |
| shelfLifeDays | 90 | `:136` | yes |
| grade | `cured` | `:137` | not in `GRADE_DISCOUNTS` (CU-03) |
| input | `meat` (+ pork, lamb, graded-carcass, meat-chicken, beef, beef-calf, cull-cow, spent-hens, broiler) | `:138-150` | yes |
| salePriceCentsPerKg | 3,000 | `:151` | yes |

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
| 9 Profit, invariants and repeatability | [stage-09-profit-invariants.md](stage-09-profit-invariants.md) | Partial (outlet-dependent economics) |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | CU-01, CU-02 |
| Medium | 6 | CU-03, CU-04, CU-05, CU-06, CU-07, CU-12 |
| Low | 4 | CU-08, CU-09, CU-10, CU-11 |

## Key source locations

- Engine: `src/farmbench/engine/value-added-processing.ts` (profile `:129-152`; shared gates, Night, disposal).
- Tools: `src/farmbench/tools/registry/value-added-processing.ts` (144.2, 145.2, 146.2, 146.3).
- Sale outlets: `market-channels.ts#sell_direct`, `markets.ts#sell_product`.
- Night: `src/farmbench/engine/labor-system.ts:546`.
- NAV/invariants: `scoring.ts:824-831`, `invariants-extra.ts:941`.
