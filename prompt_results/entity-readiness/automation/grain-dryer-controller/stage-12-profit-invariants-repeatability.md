# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -900,000 once | `automation-profiles.ts:127` |
| Annual maintenance | -70,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (~3.65 x 70,000) | ~-255,000 | `automation-assets.ts:249-272,539-540` |
| Labour upkeep (0.25 h/night x 1,800) | -164,250 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit (0.5 h/day x 1,800) | +328,500 capacity, not cash | `automation-assets.ts:431-459` |
| Drying outcome | lot moisture falls, value shrinks with dry-matter loss, fuel is expensed | `automation-effects.ts:472-579,747-788` |

The drying itself is a quality operation whose net margin depends on the moisture discount captured at sale; it is not established by source arithmetic. Upkeep and repairs roughly consume the labour credit.

## Invariants

- `assertStateInvariants` every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`); drying batch records and inventory lot shapes (`state/invariants.ts` inventory checks).

## Repeatability

Assets/rules persist at source across the year boundary; a second season, terminal state and guard-path replay were not observed.

## Result separation

- Technical support: **Partially functional** (GD-M1).
- Economic viability: **Not established**.
