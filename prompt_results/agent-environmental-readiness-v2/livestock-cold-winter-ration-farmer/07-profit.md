# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward winter preparation and punish
under-feeding through mortality, or is winter cosmetic?

## What the design says

- `README.md`: one net-asset-value score at the end of the year; the same
  deterministic engine for AI and human players; one year is 365 days, 4
  phases, 1,460 ticks.
- `lat.md/livestock-systems.md#Nutrition and growth`: winter top-ups cover the
  ration remaining after pasture and existing reserves; unconsumed top-ups
  remain in reserve and only consumed stored-feed value is charged.
- `lat.md/finance.md` (re-exported through the finance docs): feed expense
  books at consumption, so the winter ration is a real cost against NAV.

## What works

- Winter has a real economic cost: the tick draws hay/silage into
  `feedReserveKg`, consumes it, and debits the `feed` ledger account. Over the
  seed-1 winter a 10-head beef herd consumed **22.4 kg/head/day** at the −5 °C
  cold uplift (13.44 hay + 8.96 silage) vs 20 kg at +5 °C — a 12% increase.
- At the catalog base prices (hay 18 c/kg, silage 6 c/kg) that is
  **~296 c/head/day** at −5 °C, ≈**34,800 c/head over the 120-day winter**
  (≈23% of the 150,000 c/head purchase price; 99 freezing days in seed 1).
- Cold is consequential beyond feed: a 14-day open-ground exposure at
  `windChill −16` costs ~1.96 health/day (probe), and a full winter without
  shelter drives health to 0; a barn reduces that to 0.02/day.
- Under-feeding is punitive: `dailyMortality` at feed sufficiency 0 is
  **0.0202/night** (2% of head per night, ~70 head lost from 100 over 10
  nights), and `updateLivestock` adds a −2.5 health/tick starvation debit.
- The forage budget tool (`manage_forage action=budget`,
  `forageBudgetClosure`) is cold-aware: its demand uses the mid-winter ration
  at −2 °C, so an agent can plan head-days of hay/silage for winter.

## What is broken or missing

- **F-01 makes "winter preparation" pointless and worse.** A 10-head beef herd
  given 10 t hay + 10 t silage, a barn, a trough heater and ample water still
  ends the 120-day winter with **0–1 head** and health 0 (first loss day 257).
  The fully prepared herd dies roughly as surely as the unsupplied herd (first
  loss day 249), because the cold-uplift rounding marks every freezing tick
  `starved`. So the benchmark does **not** currently reward winter preparation:
  the reward signal is dominated by a defect, not by decisions.
- The economic readout does not help the agent price the winter: the
  `get_observation` cover days are at a flat 5 kg/head/day (9.6 d vs 2.5 d for
  the probe state), and `get_herd_status` is at the 12 kg baseline (4 d). An
  agent cannot see the true cost of the upcoming winter from the default read.
- There is no forward-looking winter feed-cost or shortfall projection (head ×
  winter ration × days) in the observation; `get_winter_ration` gives per-head
  rates but not totals or days-to-exhaustion.
- The whole-year profit claim could not be measured end-to-end in this pass: a
  full 1,460-tick dispatcher year costs ~1.3 s/tick (~30 min), so the profit
  assessment rests on the winter-window slices and the ledger/settlement math,
  not a completed 365-day NAV run.

## How to fix

- Fix F-01 so preparation is rewarded: a herd with adequate hay/silage, a
  heater and a barn should survive the winter and preserve condition, while a
  herd with none should lose health and head. Add a fixed-seed golden: winter
  survival (prepared) vs winter mortality (unprepared) must separate.
- Fix F-03 so the reported cover days and alerts match the winter ration; add
  a `winterFeedCostCents` / `winterDaysCover` projection to the observation.
- After that, re-run a full 365-day fixed-seed attempt and compare NAV between
  (a) an agent that builds straw/hay/silage cover + a heater + housing before
  day 246 and (b) a no-op/herd-ignored run, to confirm the winter lever shows
  up in the score.

## Status

- Evidence class: `runtime-probed` (winter window) + `source-verified` +
  ledger math; full-year NAV not executed
- Outcome: **winter is economically live and lethal, but the current cold
  uplift defect inverts the intended reward.** F-01.
