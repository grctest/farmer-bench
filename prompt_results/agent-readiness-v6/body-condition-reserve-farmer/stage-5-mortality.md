# Stage 5 - Mortality

Trace shortage mortality from Night sufficiency through head loss, movement records, cash/asset value, and sale eligibility; verify timely top-ups avert it.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Night sufficiency | `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` -> `settleMortality` (`:363-470`) -> `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:196-270`). |
| Head loss | Mortality rate x head plus fractional debt rolled to integer head loss (`livestock-tick-helpers.ts:430-465`). |
| Movement records | Death movements recorded on the herd (`src/farmbench/engine/livestock.ts:610-650`, movement kind `death` with day/year). |
| Asset/cash | `removeHead`/herd value falls; livestock NAV reads herd `valueCents` (`src/farmbench/engine/scoring.ts:832-840`); dead animals produce no sale cash. |
| Sale eligibility | Withdrawal/standstill gates via `checkLivestockSaleAllowed` (`foundation.ts:355-360`) are independent of mortality; a dead animal can never be sold because it is removed from head. |
| Averting | Feed/water sufficiency is `min(1, (pasture + reserve intake)/need)`; topping reserves raises it to 1, zeroing the starvation/thirst terms in `dailyMortality` (`livestock-reserves.ts:206-220`). |
| Bounded | Rates are clamped; head loss cannot exceed the herd. |

## Trace

- Shortfall -> sufficiency < 1 -> mortality rate rises (feed 0.02, water 0.035 per unit shortfall) -> head lost -> movement record -> value drop.
- Top-up before the Night tick -> sufficiency 1 -> only baseline/age/thermal/disease mortality remains.
- Condition also feeds mortality (`condition < 3` adds `(3-condition)*0.004`), so a recovery of condition reduces later losses.
