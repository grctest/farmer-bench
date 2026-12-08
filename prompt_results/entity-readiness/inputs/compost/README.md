# Compost (`compost`) readiness audit

Entity: **`compost`** (Finished compost; engine profile and catalog product; 4,200 ¢/acre).
Fixed evidence setup: **seed 42 · current ruleset · opening scenario "standard diversified farm" · horizon 365 days**.
Evidence mode: **source-only**; no probe authorized, so runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged after re-verification)

- **Technical support: supported.** Compost has a live engine profile, a catalog SKU, a paid application tool, a persisted dated record, and slow N/uptake/water effects that reach agronomy quality. The purchase/inventory stage is not enforced by the application tool, and the tool's provider schema is generated rather than hand-written.
- **Economic result: not evidenced.** 4,200 ¢/acre against 18 kg N/ha + 4% uptake + 8% water holding has no committed fixed-seed calibration.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity and catalog | [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md) | Pass |
| 2 Purchase and inventory | [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md) | Partial |
| 3 Application mechanics | [stage-3-application-mechanics.md](stage-3-application-mechanics.md) | Partial |
| 4 Best and worst use | [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md) | Pass |
| 5 Interaction with the enterprise | [stage-5-enterprise-interaction.md](stage-5-enterprise-interaction.md) | Pass |
| 6 Observation and alerts | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) | Pass |
| 7 Failure modes and recovery | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) | Partial |
| 8 Profit, invariants and repeatability | [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md) | Partial (economics not evidenced) |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): **Medium 3 · Low 4 · High 0 · Critical 0**.
Method and limits: [verification.md](verification.md).

**Enhancement pass:** all 7 original findings were re-derived from current source: **5/2/0/0** confirmed/corrected/invalidated/new. C-5's over-credit is one day (4 ticks), not one tick; C-6's citation was corrected. The verdict and severity counts are unchanged. Runtime was not re-probed.
