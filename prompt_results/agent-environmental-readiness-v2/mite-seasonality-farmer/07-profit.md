# 07 — Profit: does a fixed-seed year reward seasonal mite timing?

## What the design says

`lat.md/livestock.md` (Apiary) frames the apiary as a profit centre with
calibrated Varroa treatment economics, a winter-loss curve and honey sale
channels. The lens is whether a warm-brood treatment discipline out-earns
neglect or mistimed treatment in a fixed-seed 365-day year.

## What the code does (source-verified)

- Hive value is marked every tick (`bees.ts:1656`), so health and winter
  survival flow to NAV.
- Honey gain is realised only through harvest + `sell_product`; the live sale
  gate is `apiarySaleBlocked` plus the traceability gate
  (`food-safety.ts:1060`, `registry-livestock-sales.ts:850`).
- Treatment costs `calibratedVarroaTreatmentCentsPerHive()` plus the input
  lot; per seed 1 a dose cost 800c and the ledger posted the chemical expense.

## Runtime probe (seed 1, 1 colony, no winter feed)

| Strategy | Honey harvested (lb) | Year-end hive value (c) | Health (d365) | Mite (d365) |
|---|---:|---:|---:|---:|
| Neglect; harvest day 240 | 13 | 0 | 0 | 1.000 |
| Treat day 30; harvest day 240 | 17 | 1581 | 31.6 | 0.494 |
| Harvest day 150; **forced** treat day 151; harvest day 240 | 6 + 6 | 1403 | 32.5 | 0.240 |
| Harvest day 189; **forced** treat day 190 | 9 (later harvest blocked by withdrawal) | 1940 | 38.3 | 0.120 |

See also [05-colony-impact.md](05-colony-impact.md) for the day-240 state.

**Verdict: mites are not cosmetic, but the seasonal-timing reward is weak and
the economic loop cannot close in the current build.**

- Neglect is clearly punished: the colony asset goes to zero and the hive is
  left at 1 spring survivor.
- Treating at the warm peak holds health at 99.5 through the flow and keeps a
  positive year-end hive value, which is the intended reward.
- However, in seed 1 the **forced** peak treatment destroys the standing honey
  (day 151: 3.15 kg) and, because there is no non-forced path after a harvest,
  the agent is taxed a 5-point standing hit every time it treats mid-season.
  The day-30 preventive dose ends with a comparable or higher year-end hive
  value and more harvested honey than the peak dose.
- **The realised-cash comparison is not available**: every honey sale returns
  `TRACEABILITY_INCOMPLETE` (see [06-sale.md](06-sale.md)), so honey volume
  never becomes revenue on the public tool surface. The "profitable seasonal
  treatment" lens therefore cannot be verified as a cash outcome until the
  sale lineage is fixed.

## What is broken or missing for an AI agent

1. Honey revenue is unreachable (traceability gap, F-01) — profit cannot be
   realised from any strategy.
2. The forced-treatment tax (F-02, F-04) distorts the optimal timing toward
   treating early when the hive is empty, rather than the intended warm-brood
   window.
3. Honey yield does not respond strongly to mite damage inside the same
   season (the gate is late; see [05-colony-impact.md](05-colony-impact.md)),
   so the one-year economics is mostly an asset/winter-survival play.

## Fixes

- Fix the honey lot lineage (F-01) so harvesting settles to cash, then re-run
  this comparison end-to-end with revenue.
- Decouple harvesting from the treatment gate (F-02) so an agent that follows
  the design ("harvest supers, then treat") gets the intended seasonal payoff
  without a forced-treatment penalty.
- If the intended lesson is warm-month timing, confirm the calibrated
  treatment cost / honey-loss trade-off makes a day-150–190 dose strictly
  better than a day-30 dose in the seed set.
