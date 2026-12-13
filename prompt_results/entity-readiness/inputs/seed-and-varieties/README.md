# Seed and varieties (`seed-*` / variety ids) readiness audit

Entities: **`seed-*` SKUs** in `seed.json` and **variety ids** in `varieties.json` plus the engine `VARIETIES` table.
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

Premise correction (F-01): the counts in the prompt are stale. `seed.json` now has **19** products (17 crop seeds plus 2 plug SKUs) and `varieties.json` has **13** catalog variety rows (the engine `VARIETIES` table has 14). Five crops still have no variety in either source (barley, dry bean, pumpkin, sugar beet, cover mix).

## Overall verdict

**Partially functional.**

- **Technical support: supported.** Seed is catalog-priced, bought in integer units with a supplier lead time, delivered as a lot, gated by a real seed-inventory requirement, consumed at planting, and persisted as stand population and planting fitness; variety choice changes the stand's GDD target, yield factor and stress sensitivities. Two mechanics are incomplete: variety coverage and the realism SKU table.
- **Economic result: not evidenced.** No committed fixed-seed seed/variety-response reconciliation exists.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and catalog | [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md) | Pass |
| 2 Purchase and inventory | [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md) | Pass |
| 3 Application mechanics | [stage-3-application-mechanics.md](stage-3-application-mechanics.md) | Pass |
| 4 Best and worst use | [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md) | Partial |
| 5 Interaction with the enterprise | [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md) | Pass |
| 6 Observation and alerts | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Pass |
| 7 Failure modes and recovery | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Pass |
| 8 Profit, invariants and repeatability | [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) | Partial (economics not evidenced) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **Critical 0 · High 0 · Medium 2 · Low 3**.

Method and limits: [verification.md](verification.md).
