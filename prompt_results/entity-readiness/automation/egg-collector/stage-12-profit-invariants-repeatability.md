# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established; technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -3,200,000 once | `automation-profiles.ts:138` |
| Annual maintenance | -200,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (~3.65 x 200,000) | ~-730,000 | `automation-assets.ts:249-272,539-540` |
| Labour upkeep (0.5 h/night x 1,800) | -328,500 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit (1.25 h/day x 1,800) | +821,250 capacity, not cash | `automation-assets.ts:431-459` |
| Egg collection | converts accrued flock production into a lot; value is already earned by the flock | `automation-effects.ts:188-295`; `poultry.ts:1071` |

The collector does not create eggs - it moves accrued production into a saleable lot and saves labour. Cash upkeep roughly consumes the labour credit and leaves capital unrecovered. Not a measured result.

## Invariants

- `assertStateInvariants` every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`); inventory storage quality validated when present (`invariants-sensing-marketing-water.ts:161-200`), and the collector's lot omits it.
- No invariant forces `eggContaminationPct` to match the `quarantined`/`hazardAssay` stamps, which is why EG-M1 passes through.

## Repeatability

Assets/rules persist at source across the year boundary; a second season, terminal state and guard-path replay were not observed.

## Result separation

- Technical support: **Partially functional** (EG-M1).
- Economic viability: **Not established**.
