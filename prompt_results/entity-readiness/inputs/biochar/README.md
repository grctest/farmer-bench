# Biochar (`biochar`) readiness audit

Entity: **`biochar`** (Biochar; engine profile `AMENDMENT_PROFILES.biochar`; catalog SKU in `soil_amendment.json`; 9,800 ¢/acre).
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: supported with gaps.** Biochar is priced, recorded with a 730-day authored window that survives the year boundary, and its +7 % uptake and +0.12 water-holding effects are live in agronomy. The out-of-window refusal returns an unregistered code that the dispatcher turns into `HARNESS_ERROR`, expired records are never pruned so the six-record cap becomes permanent, and partial inventory is silently ignored.
- **Economic result: not evidenced.** Efficacy magnitudes are provisional and no committed fixed-seed biochar-response reconciliation exists.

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

See [findings-and-fixes.md](findings-and-fixes.md): **Critical 0 · High 1 · Medium 2 · Low 5**.

Method and limits: [verification.md](verification.md).
