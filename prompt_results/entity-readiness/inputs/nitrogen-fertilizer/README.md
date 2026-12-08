# Nitrogen fertilizer (`fertilizer-n`) readiness audit

Entity: **`fertilizer-n`** (Nitrogen fertilizer; catalog unit `lb`; catalog price 55 ¢/lb).
Fixed evidence setup: **seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is marked **not re-probed** and no runtime success is claimed.

## Overall verdict

**Partially functional.**

`Partially functional -> Partially functional` (unchanged after the enhancement pass).

- **Technical support: supported.** The product is catalog-backed, purchasable into inventory, applied through a real work order, converted to a soil N pool, consumed by the crop uptake curve, priced through the ledger, observed, and carried across ticks. One advertised loss path is unreachable and one duplicate-application guard is missing.
- **Economic result: not evidenced.** There is no committed calibration that ties the cost of N to a realized yield/quality gain for a fixed seed. The uptake factors are explicitly provisional, so entity profitability cannot be established from source.

## Enhancement pass

Re-verified against current source (no runtime probe). Counts: **6 confirmed, 2 corrected, 0 invalidated, 0 new** findings. No severity changed; corrections are line-range/scope precision (N-2, N-6). See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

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

See [findings-and-fixes.md](findings-and-fixes.md): **Medium 3 · Low 5 · High 0 · Critical 0**.
Method and limits: [verification.md](verification.md).
