# Profit

## Scope

Does a fixed-seed 365-day year reward weather-aware aeration, or is grain moisture cosmetic?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-profit.seed1.ts`, plus `probes/probe-weather-humidity.seed1.ts`)

## How moisture reaches profit

1. **Sale shrink and drying fee** — `wetLotSettlementAdjustment`
   (`src/farmbench/engine/market-sale-paths.ts:495`) turns moisture points above the catalog
   safe ceiling into both a scale shrink and a paid drying fee at settlement
   (`settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts:645`).
2. **Storage decay and wet-holding spoilage** — the Night market pass advances wet-holding
   clocks and prep-gated shrink (`src/farmbench/engine/market-system.ts:548-700`), so a wet
   lot loses bushels for every night it sits.
3. **Aeration cost** — a fan run costs `AERATION_FAN_COST_CENTS_PER_HOUR = 120` c/h;
   a 24 h run is 2,880 c, debited to `utilities`/`cash`
   (`src/farmbench/engine/drying.ts:684,2497`).
4. **Drying cost** — `dry` charges the catalog fee plus `fuel_expense`; the probe dry cost
   was 76,119 c for 1,000 bu (22→15 %).
5. **Grade and mycotoxin risk** — aeration stamps an equilibrium that caps mould risk
   (`mycotoxinRiskContextForLot`, `src/farmbench/engine/drying.ts:1374`) and can change
   grade at settlement.

## Runtime comparison (seed 1, 1,000 bu corn at 22 % in a bin, day 250 → day 365, real Night pass)

| Policy | Fan cost | Dryer cost | End moisture | End qty | Sale cash | Net after costs |
|---|---|---|---|---|---|---|
| Do nothing | 0 | 0 | 22 % | 885 | 269,860 c | **269,860 c** |
| Weather-aware aeration (4 fan days) | 11,520 c | 0 | 14.3 % | 796 | 300,136 c | **288,616 c** |
| Fuel dry at harvest (22→15 %) | 0 | 76,119 c | 15 % | 803 | 303,576 c | **227,457 c** |

- Weather-aware aeration beats doing nothing by **+18,756 c ($187.56)** on this 1,000-bu
  lot — it is not cosmetic.
- Aeration beats fuel drying by **+61,159 c ($611.59)** for the same outcome, because a
  few cheap fan days cost ~$115 vs ~$761 for the dryer.
- The aeration policy ran only on 4 days out of 116 (those with equilibrium at least 0.5
  points below the lot), using the same weather the agent can read from
  `get_observation`/`get_storage_status`.

## Verdict on the profit lens

**Not advisory-only.** Daily humidity changes the settlement value of a stored lot through
real shrink, fee, decay and drying-cost paths. However, the reward is modest relative to
the rest of a farm's economics (a $188 gain on a 1,000-bu (~$4,400) lot, ≈4 %), and the
aeration-vs-dryer choice is one-sided: aeration is strictly cheaper and becomes the only
economically rational strategy once the agent can run it for a few days.

## What is broken or missing

- **Aeration dominates fuel drying (finding 8, Info).** With 120 c/h fan cost and the
  0.02 gal/bu-point fuel band, four 24 h fan days ($115.20) replace a $761 dryer run. The
  cost of the "humidity edge" is ~6.6× lower than the dryer; no heat/speed penalty offsets
  it because heat damage is unreachable (finding 1). The decision is real, but there is no
  meaningful trade-off once the agent notices.
- **Full-year scripted dispatcher run was not completed** in this pass: a scripted
  365-day dispatcher year exceeded a 10-minute budget in this environment. The profit
  evidence is a 116-day real storage-season window plus the full 365-day weather calendar.
- **Grain produced by the standard scripted year is sold at harvest**, so the default
  scripted run does not exercise the storage/aeration branch at all; the lens requires an
  agent that deliberately holds grain.

## How to fix

- Balance (optional, design choice): raise `AERATION_FAN_COST_CENTS_PER_HOUR` or scale it
  with lot size (e.g. cents/bu/hour) so fan cost is proportional to the tonnage being
  aerated; the current flat rate makes a 20,000-bu bin almost free to aerate.
- Keep the weather-driven equilibrium as the edge, but make the over-ceiling dryer a real
  option (finding 1) so the agent can trade fuel/time against heat dockage.
- Verify the money path with a scripted full year that stores a wet lot past harvest.
