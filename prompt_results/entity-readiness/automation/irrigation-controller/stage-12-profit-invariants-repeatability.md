# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -1,200,000 once | `automation-profiles.ts:115` |
| Annual maintenance | -90,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (~3.65 x 90,000) | ~-329,000 | `automation-assets.ts:249-272,539-540` |
| Labour upkeep (0.25 h/night x 1,800) | -164,250 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit (0.5 h/day x 1,800) | +328,500 capacity, not cash | `automation-assets.ts:431-459` |
| Tuning benefit | only below 85% uniformity (`water-rights.ts:919-923`) | `water-rights.ts#pivotUniformityFactor` |

The capacity credit roughly offsets upkeep and repairs but not capital; the tuning benefit is conditional and unquantified without a run. This is arithmetic, not a measured result.

## Invariants

- `assertStateInvariants` every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`); work-order effect shape for `irrigate_field` (`invariants-foundation.ts:878`).
- IC-H1 pauses an order with a non-machine `machineId`; the invariant set accepts it because it does not require a bound machine to exist in the fleet.

## Repeatability

Assets/rules persist at source across the year boundary; a second season, terminal state and guard-path replay were not observed.

## Result separation

- Technical support: **Partially functional** (IC-H1).
- Economic viability: **Not established**.
