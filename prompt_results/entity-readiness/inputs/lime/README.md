# Lime (`lime`) readiness audit

Entity: **`lime`** (Agricultural lime; catalog category `soil_amendment`; catalog unit `t`; catalog price 3,500 ¢/t).
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

Premise correction (F-L0): `lime` is **not** the only catalog soil amendment. `src/farmbench/catalog/data/products/soil_amendment.json` lists five products (lime, compost, biochar, mycorrhizal inoculant, seed treatment). Lime is the only one priced per ton (`base_price.unit: 't'`), which is what the liming path requires.

## Overall verdict

**Partially functional.**

- **Technical support: supported with gaps.** Lime is catalog-backed and purchasable in whole tons, applied only with an owned lime-kitted spreader, consumed from inventory with one balanced posting, and raises pH through `applyLime`; pH sufficiency reaches yield through `phQualityFactor`, and stale lime retains a 3 % grading drag. The surface-then-incorporate credit does not reach the advertised full correction, and lime orders have no reservation or duplicate guard.
- **Economic result: not evidenced.** No committed fixed-seed lime-response reconciliation exists; the pH response curve is provisional (`src/farmbench/engine/soil.ts:715-731`).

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

See [findings-and-fixes.md](findings-and-fixes.md): **Critical 0 · High 1 · Medium 3 · Low 4**.

Method and limits: [verification.md](verification.md).
