# Stage 7 - Profit

Whether a fixed-seed year rewards overwintering strong colonies.

Evidence: **source-verified** / **committed-artifact** as labelled, plus
arithmetic estimates from catalog constants (explicitly not runtime results).
No runtime probe was run.

## What the numbers are

- Apiary book value is part of NAV: `state.apiary.reduce(valueCents)`
  (scoring.ts:805-808), alongside the honey-grade NAV bucket
  (scoring.ts:662-668).
- Prices: a colony costs 25,000 cents to establish (apiary.json:10), extracted
  honey is 500 cents/lb (livestock.json:20-34), sugar syrup is 120 cents/kg
  (bee_supply.json:5-19), and a pollination offer pays the calibrated midpoint
  of the 6,500-9,000 cents/hive band (bees.ts:1857; apiary.json via
  `calibratedPollinationFeeCentsPerHive`).
- Winter feed for one colony is 27.17 kg of reserve (60 lb). If bought as
  syrup that is about 3,260 cents ($32.60) per colony-year.
- **Arithmetic estimate, not a run:** at the 20,000-bee cap and full health,
  a yard-placed colony with no field seam produces at most
  `0.08 kg/day * (20,000/10,000) * 181 days` = ~29 kg per colony-year; a colony
  on a blooming crop field (x1.25 bloom bonus) placed near bloom (x1.15) tops
  out near 42 kg. At forage 0.7 those are ~20 kg and ~29 kg. The winter reserve
  is 27.17 kg, so an unsited colony is roughly break-even at best, while good
  siting can carry a surplus. A harvest-then-feed strategy (sell the honey, buy
  ~27 kg syrup for 3,260 cents) is what makes honey reliably pay. The
  calibrated `surplusHoneyLbPerHivePerYear` band of 55-75 lb (25-34 kg) is
  reachable only with a bloom field and decent weather, and its pricing helper
  has no callers (N12).
- **Committed artifact:** the generic scripted-year attempts are unprofitable
  (`docs/reference/scripted-year-baseline.json`:14-45, seeds 1-3), while the
  `winter-colony-survival-farmer` lens records `deltaCents: 80000` and
  `pass: true` (scripted-year-baseline.json:664-672).

## What that evidence is worth

The +$800 winter delta is **not** a season result. The lens injects a
synthetic honey inventory lot valued 100,000 cents in the careful arm and
20,000 in the control arm, runs no tool step and never touches an apiary
(lifecycle-drivers-environmental.ts:943-950, 372-391) - **N2, Medium**. No
scenario runs a populated apiary through a winter - **N1, High**.

## Gaps for an agent

- Overwintering is economically decisive in principle (colonies are capital,
  spring flow and pollination revenue depend on survivors, feeding and queens
  are priced), but the committed evidence does not demonstrate that a
  fixed-seed year rewards preparation. It only demonstrates that a more
  valuable honey lot raises NAV.
- The per-colony loss draw ignores colony strength (N7), so a weak colony is
  priced like a strong one at the winter roll.
- Any live colony counts as a full pollination hive (N5), so a barely-alive
  survivor can still earn a contract.

## Verdict

**Economically wired, evidentially unproven.** Costs, revenues, NAV and the
loss write-off all settle through real ledger paths, but the only published
winter-colony counterfactual is a lot-value proxy and no 365-day winter run
exists. The agent's edge - prepare the colony before day 365 - is mechanically
plausible (feed, mite, queen all raise survival) but not measured end to end.
