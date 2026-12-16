# Stage 2 - Pond siting and water: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `build_fish_pond` siting preview via `aquacultureForField` | source-verified | pass |
| Reachable | Water supply from wells/rights; drought curtailment writes `waterDeliveredLToday`/`waterShortagePct` (`pondWaterSupplyL`, private) | source-verified | pass |
| Executed | `advanceAquacultureNight` shares finite supply across stocked ponds | source-verified | pass |
| Effective | 2,000 L/acre/day demand (brief) vs delivered supply; shortage drives health/mortality | source-verified (shortage field) / historical (rate) | partial |
| Observable | Water shortage published on pond status | source-verified | pass |
| Settled | Drought severity lowers delivered litres when no wells/rights exist (FP-01 fixed) | source-verified | pass |

**Verdict.** Partial: FP-01 is resolved; the exact demand constant and its mortality slope were not re-probed.
