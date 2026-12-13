# Biologicals (`mycorrhizal_inoculant` / `seed_treatment`) readiness audit

Entities: **`mycorrhizal_inoculant`** (Mycorrhizal inoculant; 2,600 ¢/acre; uptake ×1.12 for 120 days) and **`seed_treatment`** (Seed-applied biological; 1,500 ¢/acre; uptake ×1.05 for 60 days), both engine profiles in `AMENDMENT_PROFILES` with catalog SKUs in `soil_amendment.json`.
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: supported with gaps.** Both profiles are priced, dated and effective through `amendmentUptakeFactor` in agronomy, and a treated seed lot records its prepaid treatment at planting without a second charge. However, the out-of-window refusal is an unregistered code that becomes a `HARNESS_ERROR`, the prepaid planting path bypasses the record cap and can trip the state invariant, and expired records are never pruned.
- **Economic result: not evidenced.** Efficacy magnitudes are provisional and no committed fixed-seed biological-response reconciliation exists.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and catalog | [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md) | Pass |
| 2 Purchase and inventory | [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md) | Pass |
| 3 Application mechanics | [stage-3-application-mechanics.md](stage-3-application-mechanics.md) | Partial |
| 4 Best and worst use | [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md) | Partial |
| 5 Interaction with the enterprise | [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md) | Pass |
| 6 Observation and alerts | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Pass |
| 7 Failure modes and recovery | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Partial |
| 8 Profit, invariants and repeatability | [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) | Partial (economics not evidenced) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **Critical 0 · High 2 · Medium 2 · Low 5**.

Method and limits: [verification.md](verification.md).
