# Freezing processing line (Freezing) - entity readiness audit

Source-only audit of the single `freezing` value-added processing line in FarmBench. Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical**.

Persona record (declared, not executed - no dispatcher probe was authorised): seed `farmbench-processing-audit-2026`, default `standard` ruleset, opening scenario `standard` single-enterprise farm with the blast freezer owned and one raw produce lot on hand, horizon one 365-day crop year (Year 0, days 1-365, four phases/day). Runtime behaviour is **not re-probed**.

## Verdict

**Partially functional.**

- **Technical support: supported end to end, with defects.** Registered once, buildable with capital and an idempotence guard, real batch minting, Night spoilage at 180 days, shared sale gate, NAV once, invariants and persistence. Material defects: graded-lot laundering intake (FZ-03) and the direct-outlet book cap (FZ-02).
- **Economic result: strongly positive at `sell_product`, exactly zero margin at `sell_direct`.** Per kg of raw potato (26.455c/kg), 0.97 yield at 1,500c/kg pays 1,455c against 656.455c of input + labour (as named) + energy: **+798.55c per kg of raw produce** (+823.24c per kg frozen, +239,564c/day at 300 kg). At the shipped labour charge: +946.05c/kg (+283,814c/day). Capital 5,600,000c. Source-derived arithmetic only.

## Line profile (source-verified)

| Field | Prompt claim | Source | Match |
|---|---|---|---|
| kind id | `freezing` | `value-added-processing.ts:106` | yes |
| capitalCents | 5,600,000 | `:108` | yes |
| capacityKgPerDay | 300 | `:109` | yes |
| labourMinutesPerKg | 6 | `:110` | yes |
| energyCentsPerKg | 480 | `:111` | yes |
| yieldRatio | 0.97 | `:112` | yes |
| shelfLifeDays | 180 | `:113` | yes |
| grade | `frozen` | `:114` | not in `GRADE_DISCOUNTS` (FZ-04) |
| input | `produce` (+ eight aliases) | `:115-126` | yes |
| salePriceCentsPerKg | 1,500 | `:127` | yes |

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
| High | 3 | FZ-01, FZ-02, FZ-03 |
| Medium | 6 | FZ-04, FZ-05, FZ-06, FZ-07, FZ-08, FZ-12 |
| Low | 3 | FZ-09, FZ-10, FZ-11 |

## Key source locations

- Engine: `src/farmbench/engine/value-added-processing.ts` (profile `:106-128`; shared gates, Night and disposal as in the sibling audits).
- Tools: `src/farmbench/tools/registry/value-added-processing.ts` (144.2, 145.2, 146.2, 146.3).
- Sale outlets: `market-channels.ts#sell_direct`, `markets.ts#sell_product`.
- Postharvest: `src/farmbench/engine/postharvest.ts` (profiles, graded-lot lifecycle).
- Night: `src/farmbench/engine/labor-system.ts:546-547`.
- NAV/invariants: `scoring.ts:824-831`, `invariants-extra.ts:941`.
