# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -400,000 once | `automation-profiles.ts:163` |
| Annual maintenance | -30,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (up to ~3.65 x 30,000) | up to ~-110,000 | `automation-assets.ts:249-272,539-540` |
| Labour capacity credit (0.1 h/day x 1,800) | +65,700 capacity, not cash | `automation-assets.ts:431-459` |
| Deterrence | 0.25 loss share while serviced and powered | `farm-security.ts:63,469-509` |

The benefit is avoided theft loss, which depends on theft frequency, severity and exposure; it is not established by source arithmetic. The deterrence also works without a rule, so the service cost is optional while condition never decays in that case (SC-M6) - a free-benefit asymmetry, not a measured profitability.

## Invariants

- `assertStateInvariants` every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`).

## Repeatability

Assets/rules persist at source across the year boundary; a second season, terminal state and guard-path replay were not observed.

## Result separation

- Technical support: **Partially functional**.
- Economic viability: **Not established**.
