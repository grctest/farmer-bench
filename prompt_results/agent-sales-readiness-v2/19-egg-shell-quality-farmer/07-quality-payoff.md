# 07 — Quality payoff: broken vs intact shells under seed 1

Docs: `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/livestock.md#Poultry lifecycle and hatchery`.
Source: `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier` (line 265), `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` (line 98), `#floorEggNightPatch` (~line 875), `#floorEggDegradationFor` (`poultry.ts:765`), `src/farmbench/engine/livestock-sale-gate.ts` (`LOT_QUARANTINED`).

## The payoff is real

Fixed-seed (`seed 1`) dispatcher probe: 78 egg units collected from the same flock/state, three sale attempts with the persisted flock shell % and lot grade set to the three documented outcomes.

| Leg | Flock shell | Lot grade | `eggShellQualityMultiplier` | `productQualityMultiplier` | Revenue (c) | Ratio |
|---|---:|---|---:|---:|---:|---:|
| Intact | 100 | A | 1.0 | 1.0 | 2,165 | 1.000 |
| Broken shell | 70 | B | 0.6 | 0.54 | 1,169 | 0.540 |
| Bad shell | 60 | C | 0.5 | 0.359 | 778 | 0.359 |

Revenue is 78 eggs = 6.5 dozen at 320 c/dozen = 2,080 c, × welfare 1.041 = 2,165 c. On top of the grade haircut (B 0.9 / C 0.72), the shell multiplier (0.6 / 0.5) and the flock-mean factor are applied, giving the 0.540 / 0.359 totals. So a degraded shell is not cosmetic: it is a real ~46 % / ~64 % cut in egg cash.

The same shell signal also reduces the number of eggs: `layerLayMultiplier` multiplies by `shellQualityPct / 100`, so a flock at 70 % lays ~30 % fewer eggs as well.

## But the broken-shell state is not reachable through play

- **Floor-egg loss is reachable** and immediate: the seed-1 setup probe collected eggs after 3 days without a daily harvest; a `Night` pass on uncollected eggs produced `floorEggContaminationPct 5.673`, broke a share of units (`collectableFloorEggUnits`) and stamped the lot `grade: 'contaminated'`, `quarantined: true` (`registry-livestock.ts:2016`, `species-husbandry.ts:875`).
  - Trying to sell that lot returns the unregistered code `LOT_QUARANTINED`; the dispatcher turns it into `HARNESS_ERROR` ("tool sell_product returned unregistered result code LOT_QUARANTINED") instead of a normal refusal.
- **Shell-quality degradation is not reachable**: no natural/ageing/feed path lowers `shellQualityPct`; only `startForcedMolt` does (−6, then +4 after 45 days). A 365-day season can reach `< 80` only on day ~361 after 9 molts and 22,500 c of molt fees (see 02). The intact-vs-B gap is therefore real in code but effectively unreachable to the agent.
- **A broken-shell payoff via the C grade** requires `shellQualityPct < 80` too; the same unreachability applies.

## What works / what is missing

- Works: the multiplier chain, the grade table, and the documentation promise that better shells pay more. A contaminated lot is refused (it just crashes the harness in doing so).
- Missing: any husbandry lever that moves shell quality in either direction; a sale refusal that returns a registered code and a recovery hint instead of `HARNESS_ERROR`; and an observation warning when eggs are at risk of the floor-egg loss (the `shell` alert only fires below 80, which is unreachable; `poultryNextActions` tells the agent to collect at `productUnits >= 12`, but the floor-egg grace is 2 days).

## Fixes

1. Register `LOT_QUARANTINED`/`FEED_SAFETY_HOLD` in `src/farmbench/tools/tool-codes.ts` and return a real refusal with a cleanup enabling tool (see 03).
2. Add a natural shell-quality decline and a care lever (see 02).
3. Add a floor-egg risk warning to the eggLay observation when `floorEggAgeDays >= 1` (or `productUnits` is left uncollected through a Night), with the 2-day grace explicitly named.
