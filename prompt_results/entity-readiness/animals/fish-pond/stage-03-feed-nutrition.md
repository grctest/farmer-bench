# Stage 3 - Feed and nutrition

## Verdict

**Fully functional** for the modeled ration. Feed is prepaid at stocking (100c/fingerling alongside the 200c fingerling), the ration plan changes growth and water stress, and weight at harvest is derived from persisted grow-out days, not from a caller label.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `stock_fish_pond` (fingerlings/feed), `manage_fish_pond` (`ration: plan/under/over`), `get_fish_pond_status` (`rationOptions`) | `crop-animal-expansion.ts` | source-verified |
| Reachable | Stocking needs an in-season, unstoked pond, an integer count within `floor(acres*500)` and cash for `fingerlings * (200 + 100)c` | `stockFishPond` | source-verified |
| Executed | Stocking posts one `livestock` debit / `cash` credit for fingerlings+feed, sets `fingerlings`, `growthDays 0`, health/survival 100, ration `plan` | `stockFishPond` | source-verified |
| Effective - growth | Each Night: `growthDays += health >= 50 ? (ration === 'under' ? 0.5 : 1) : 0`, capped at 120 | `advanceAquacultureNight` | source-verified |
| Effective - overfeed | Ration `over` adds 0.2 resource stress and -3 health per Night; `under` halves growth | `advanceAquacultureNight` | source-verified |
| Effective - weight | Harvest quantity = `round(surviving * 1.5 * min(1, growthDays/120))` lb - feed/ration reach weight through `growthDays` | `harvestFishPond` | source-verified |
| Once | The 300c/fingerling charge happens only at stocking; care charges a separate 500c/visit | `stockFishPond`, `careForFishPond` | source-verified |
| Observable | Status publishes grow-out days, remaining days, survival, ration and harvest readiness; care emits a `POND_CARE` notice | `fishPondStatus`, `careForFishPond` | source-verified |
| Durable | `fingerlings`, `growthDays`, `ration`, `healthPct`, `survivalPct` persist on the pond | `FishPondState` | source-verified |

## Trace

There is no separate feed-purchase action: the 100c/fingerling feed charge is capitalized at stocking together with the fingerling cost, and subsequent `care` visits are the husbandry (500c, +10 health, ration plan). A feed action that changes cash but not fish weight does not exist here - the ration does change `growthDays`, which is the only weight input at harvest. Overfeeding degrades water/health; underfeeding stunts.

## Findings

None specific to this stage.
