# Crop protection SKUs readiness audit

Entities: **`crop protection SKUs`** from `src/farmbench/catalog/data/products/crop_protection.json` (five products: `herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`, `fungicide-generic`, `fungicide-blight`, all priced per litre).
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: supported with gaps.** SKUs are catalog-priced, bought with a lead time, gated by phase/scouting/drift/resistance checks, applied through a real work order that debits inventory, posts expense, records residues and stamps resistance, and their pest/weed effect is priced in agronomy. The advertised per-pass label max-rate hard block is bypassable through the documented `rate_l_ac` alias, its code is unregistered, and the annual maximum rate is never enforced.
- **Economic result: not evidenced.** No SKU-attributable economics exist (no calibration ties a pass cost to a realised yield/quality gain), so profitability cannot be established from source.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and catalog | [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md) | Pass |
| 2 Purchase and inventory | [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md) | Pass |
| 3 Application mechanics | [stage-3-application-mechanics.md](stage-3-application-mechanics.md) | Partial |
| 4 Best and worst use | [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md) | Partial |
| 5 Interaction with the enterprise | [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md) | Pass |
| 6 Observation and alerts | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Partial |
| 7 Failure modes and recovery | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Partial |
| 8 Profit, invariants and repeatability | [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) | Partial (economics not evidenced) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **Critical 0 · High 1 · Medium 3 · Low 3**.

Method and limits: [verification.md](verification.md).
