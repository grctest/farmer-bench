# Phosphate and potash fertilizer (`fertilizer-p2o5` / `fertilizer-k2o`) readiness audit

Entities: **`fertilizer-p2o5`** (Phosphate, P₂O₅ basis, catalog unit `lb`, 60 ¢/lb) and **`fertilizer-k2o`** (Potash, K₂O basis, catalog unit `lb`, 55 ¢/lb).
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: supported with gaps.** Both products are catalog-backed, purchasable into inventory in whole pounds, applicable through the shared fertilizer work order, converted to elemental P/K, drawn down by the GDD-shaped uptake curve, subject to live runoff above the published thresholds, and carried under invariants. The runoff and excess-P/K paths have reachability gaps described below.
- **Economic result: not evidenced.** Sufficiency magnitudes are provisional (`src/farmbench/engine/crop-nutrients.ts:158-188`) and no committed fixed-seed P/K response reconciliation exists, so profitability cannot be established from source.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and catalog | [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md) | Pass |
| 2 Purchase and inventory | [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md) | Pass |
| 3 Application mechanics | [stage-3-application-mechanics.md](stage-3-application-mechanics.md) | Pass |
| 4 Best and worst use | [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md) | Partial |
| 5 Interaction with the enterprise | [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md) | Pass |
| 6 Observation and alerts | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Partial |
| 7 Failure modes and recovery | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Partial |
| 8 Profit, invariants and repeatability | [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) | Partial (economics not evidenced) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **Critical 0 · High 1 · Medium 2 · Low 7**.

Method and limits: [verification.md](verification.md).
