# Gate 3 - Progressive and bounded

Mortality, health decline and stalled growth must worsen under clamped rates; no instant reset or
unbounded integer.

| Trace item | Evidence |
|---|---|
| Public tool | Night after stocking / care / ration. |
| Handler | `advanceAquacultureNight` (animal-enterprises.ts:887-1001). |
| Progressive rule | Health = clamp(30..100, prev + (cared?+3:-2) + (over?-3:0) - resourceStress*5 - diseaseStress) (907-917). Stress = (100-health)/100 + hotDry 0.5 + resourceStress 0.5 + diseaseStress (918-922). Mortality = `FISH_DAILY_MORTALITY_RATE * (1+stress)` (923). Growth +1/day (0.5 under) only if health >= 50 (939-943). |
| Bounds | `FISH_DAILY_MORTALITY_RATE = 0.005` (138); survival floored at 40 (925-928); health floor 30 (907); growth capped `FISH_GROWTH_DAYS = 120` (55, 939-940); oxygen/disease clamped 0..100 (521-525). |
| Water | Delivered litres = demand x allocation factor; shortage clamped 0..1 (893-898); shared supply across ponds (480-519, 869-884). |

## Verdict: Fully functional
Rates are explicit, clamped and compounding; the survival floor is an explicit lower bound so losses cannot run to an unbounded integer.
