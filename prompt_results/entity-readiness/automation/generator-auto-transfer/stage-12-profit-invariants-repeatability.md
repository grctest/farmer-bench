# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -2,800,000 once | `automation-profiles.ts:152` |
| Annual maintenance | -160,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (outage nights only, up to ~3.65 x 160,000) | up to ~-584,000 | `automation-assets.ts:249-272,539-540` |
| Labour upkeep (0.1 h/night x 1,800) | -65,700 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit | 0 (profile saves 0 h) | `automation-profiles.ts:155` |
| Benefit | avoided outage losses for other automation | `power-system.ts:236-245` |

The benefit is avoided losses during outages, which depends on outage frequency and on what automation would otherwise be blocked; it is not established by source arithmetic. Upkeep alone (annual + repairs + labour) is ~0.8M/yr against a 2.8M capital.

## Invariants

- `assertStateInvariants` every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); power fields validated (361-390); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`).

## Repeatability

Assets/rules persist at source across the year boundary; a second season, terminal state and guard-path replay were not observed.

## Result separation

- Technical support: **Partially functional**.
- Economic viability: **Not established**.
