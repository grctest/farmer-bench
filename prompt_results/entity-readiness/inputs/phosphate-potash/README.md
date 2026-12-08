# Phosphate and potash fertilizer (`fertilizer-p2o5` / `fertilizer-k2o`) readiness audit

Entity: **`fertilizer-p2o5` / `fertilizer-k2o`** (P₂O₅ 60 ¢/lb, K₂O 55 ¢/lb; catalog unit `lb`).
Fixed evidence setup: **seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**; no probe authorized, so runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

`Partially functional -> Partially functional` (unchanged after the enhancement pass).

- **Technical support: supported.** Both products are catalog-backed, purchasable into inventory, applicable through real work orders, converted to elemental P/K soil pools, drawn by the uptake curve, settled through the ledger, and observed.
- **Economic result: not evidenced.** P/K sufficiency and response magnitudes are provisional; no committed fixed-seed reconciliation exists.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **4 confirmed, 2 corrected, 0 invalidated, 1 new** finding (NEW-01, Low). PK-3 was narrowed: a pool-threshold P/K alert exists, but no runoff/sufficiency projection alert does. See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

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

See [findings-and-fixes.md](findings-and-fixes.md): **Medium 2 · Low 4 · High 0 · Critical 0**.
Method and limits: [verification.md](verification.md).
