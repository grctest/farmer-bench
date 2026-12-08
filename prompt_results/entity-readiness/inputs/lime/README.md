# Lime (`lime`) readiness audit

Entity: **`lime`** (Agricultural lime; catalog unit `t`; catalog price 3,500 ¢/t).
Fixed evidence setup: **seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**; no probe authorized, so runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

`Partially functional -> Partially functional` (unchanged after the enhancement pass).

- **Technical support: supported with one serious gap.** Lime is catalog-backed, purchasable in tons, applied through a real work order that consumes ton inventory and raises pH, and the pH feeds `phQualityFactor`. However, open lime orders do not reserve inventory, so two orders can each pass the availability check and the second completion throws (crash/state-corruption risk). The enhancement pass also found that lime acidifies pH in [6.8, 7) (NEW-01).
- **Economic result: not evidenced.** No committed fixed-seed lime response/payback reconciliation exists; the pH response is described as provisional.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **7 confirmed, 0 corrected, 0 invalidated, 1 new** finding (NEW-01, Medium). See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and catalog | [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md) | Pass |
| 2 Purchase and inventory | [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md) | Partial |
| 3 Application mechanics | [stage-3-application-mechanics.md](stage-3-application-mechanics.md) | Partial |
| 4 Best and worst use | [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md) | Partial |
| 5 Interaction with the enterprise | [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md) | Pass |
| 6 Observation and alerts | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Pass |
| 7 Failure modes and recovery | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Partial |
| 8 Profit, invariants and repeatability | [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) | Partial (economics not evidenced) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **High 1 · Medium 2 · Low 4** originally, plus **1 new Medium** (NEW-01) in the enhancement pass.
Method and limits: [verification.md](verification.md).
