# Stage 7 - Profit: does a bloom-aligned year pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed in this
audit (rules forbid running the app), so this stage is source-derived
economics only, not a measured profit.

## What the source implies

- Honey accrues only inside the catalog nectar season and only from queenright,
  non-rented colonies (`bees.ts` 1307-1318). Bloom alignment raises the daily
  gain through `bloomMultiplier` (1.25 bloom vs 0.3 cut/dearth vs 0.55 wildflower
  gap) and through `forageIndex`'s bloom factor (1 vs 0.3,
  `apiary-quality.ts` 433).
- Mowing a bloom crop is punished: 45 days at 0.3 multiplier, plus health and
  population debits after the 28-tick grace (`bees.ts` 1331-1341).
- Misalignment is also punished on the contract side: a pollination contract
  with no delivered colony settles at the 25% booking fee
  (`bees.ts` 1762-1771; `apiary-booking-fee.ts` 4).
- Harvest only realizes honey the extraction/storage capacity can clear
  (`apiary-quality.ts` 913-945), so capacity, not bloom, can bind first.

Order-of-magnitude arithmetic (not a run): with `daily_nectar_flow_kg = 0.08`,
20,000 bees, 80% health, near-bloom 1.15 and a 1.25 bloom bonus, one colony
gains roughly `0.08 * 1.15 * 1.25 / 4 * 2 * 0.8 * forageWeather` kg per tick.
At `forageWeather` 0.6-0.9 that is about 0.03-0.04 kg/tick, 0.11-0.15 kg/day,
or 20-27 kg over the 181-day season - the same order as the calibrated
55-75 lb/hive surplus band (`calibrated-livestock.ts` 375-386).

## Why it is not demonstrated

- The calendar misbasis (F33-01) means an agent following the published dates
  is systematically late, so the reward for aligning to the real bloom is not
  visible in the readouts it sees.
- The wildflower gap and bloom bonus only apply to seamed colonies
  (F33-04), so a default apiary does not experience the calendar at all.
- No deterministic 365-day driver run was made; the published reference year
  is a scripted crop-and-layer driver, not a bloom-apiary agent.

## Verdict

The mechanics are live and directionally correct (bloom pays, mowing does
not), but a bloom-calendar-driven profitable year is **not proven**. Runtime
behavior: not re-probed.
