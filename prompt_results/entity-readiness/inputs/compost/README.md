# Compost (`compost`) readiness audit

Entity: **`compost`** (Finished compost; engine profile `AMENDMENT_PROFILES.compost`; catalog SKU in `soil_amendment.json`; 4,200 ¢/acre).
Fixed evidence setup: **seed 42 · current ruleset (`realism_v1`) · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**. No dispatcher probe was authorized, so runtime behaviour is **not re-probed** and no runtime success is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: supported with gaps.** Compost is priced, recorded with a dated 365-day window, and its uptake (+4 %), water-holding (+0.08) and slow-release N (18 kg/ha amortised per tick) effects are live in agronomy. However, the out-of-window refusal returns an unregistered code that the dispatcher turns into a `HARNESS_ERROR`, expired records are never pruned so a field permanently hits the six-record cap, and partial inventory is silently ignored.
- **Economic result: not evidenced.** The efficacy magnitudes are provisional and no committed fixed-seed compost-response reconciliation exists.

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
