# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -1,800,000 once | `automation-profiles.ts:104` |
| Annual maintenance | -120,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (up to ~3.65 x 120,000; fewer when health is capped) | up to ~-438,000 | `automation-assets.ts:249-272,539-540`; `automation-effects.ts:388-390` |
| Labour upkeep (0.25 h/night x 1,800) | -164,250 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit (0.75 h/day x 1,800) | +492,750 capacity, not cash | `automation-assets.ts:431-459` |
| Health effect | +0.5/night toward 100, no direct cash | `automation-effects.ts:369-400` |

At best the capacity credit roughly offsets cash upkeep; capital and the uncapped-repair case are not recovered. This is arithmetic, not a measured result.

## Invariants

- `assertStateInvariants` every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`).

## Repeatability

Assets/rules persist at source across the year boundary; a second season, terminal state and guard-path replay were not observed.

## Result separation

- Technical support: **Partially functional**.
- Economic viability: **Not established**.
