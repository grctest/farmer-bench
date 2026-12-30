# 02 — Cold uplift

## Scope

`RUMINANT_COLD_UPLIFT`, `MONOGASTRIC_COLD_UPLIFT`, and the per-species demand
raise under freezing weather.

## What the design says

- `lat.md/livestock-systems.md#Nutrition and growth`: rations, growth and feed
  conversion; the winter top-up covers the ration remaining after pasture and
  existing reserves; only consumed stored-feed value is charged.
- `lat.md/nutrient-herd-detail.md#Reserves and mortality`: cold/heat warnings
  align with the tick's own bands.
- `lat.md/weather.md#Daily weather`: seeded daily tMinC drive freezing days.

## What works

- Constants: `RUMINANT_COLD_UPLIFT = 0.12` and `MONOGASTRIC_COLD_UPLIFT = 0.2`
  in `src/farmbench/engine/grazing.ts` lines 129–131.
- Ruminants: `winterRationForHousing` scales the stored hay/silage by
  `1 + uplift` when `winterActive && tMinC < 0`. Probe (seed 1, day 350, −5 °C):
  beef 13.44 hay + 8.96 silage kg/head/day vs 12/8 at +5 °C; dairy, sheep and
  feedlot scale the same way.
- Monogastrics: the tick's winter branch computes
  `baselineNeedPerHead * (1 + MONOGASTRIC_COLD_UPLIFT)` for
  swine/layer/broiler (since their hay/silage tables are zero)
  (`src/farmbench/engine/livestock-tick.ts` lines 1405–1415).
- The winter top-up is state-mutating: `topUpWinterReserve` moves hay/silage
  from inventory into `herd.feedReserveKg` and charges only consumed value
  (`consumeStoredForage` + `updateLivestock`).

## What is broken or missing

- **F-01 (Critical): the uplifted ration makes the herd `starved`.** On a
  freezing day the beef need is `(12 + 8) * 1.12 = 22.4` kg/day →
  `5.6000000000000005` kg/head/tick → 10 head = `56.00000000000001` kg.
  `consumeStoredForage` rounds the hay/silage draw to whole kg (`Math.round`),
  so `winterTopUpKg = 56`, and `updateLivestock` (`livestock.ts:273`) compares
  `56 < 56.00000000000001` → **starved**, −2.5 health/tick, no recovery.
  Probe: 10 beef with 10 t hay + 10 t silage, barn and heater lose 9/10 head
  over days 246–365 (first loss day 257); a direct `updateLivestock` call with
  56 kg vs 56.00000000000001 kg drops health 100 → 97.5 in one tick.
  (`get_observation`/`get_herd_status` cover days still say 9.6 d / 4 d —
  see F-03.)
- **F-04 (Medium): the uplift is gated on the pasture-stalled window.** The
  `tMinC < 0` branch lives inside `if (winterActive ...)` with
  `winterActive = day 246–365`. Seed 1 has 24 freezing days before day 246
  (e.g. day 1, tMin −1.3). Probe: `winterRationForHousing` at day 100, −5 °C
  returns 0 hay/0 silage; the day-1 beef tick consumes 12 kg/day (baseline, no
  uplift).
- **F-06 (Medium): the monogastric uplift is invisible.** `get_winter_ration`
  for layer/swine/broiler returns 0 hay and 0 silage; there is no field showing
  the +20% baseline need that the tick applies.
- **Wind-chill does not raise demand.** The uplift keys on air `tMinC < 0`, not
  on `coldStressIndex`/`stressIsDangerous`. A dangerous wind-chill day with
  tMinC just above 0 gets no ration increase (and in seed 1 all 48 dangerous
  days happen to also be < 0, so the gap is latent).
- **No dry-cow discount in winter.** `baselineNeedPerHead` applies `dryCow`
  0.65× but the winter stored ration override ignores it; a dry cow is fed the
  full winter hay/silage.

## How to fix

- Fix the starvation arithmetic (F-01): compare with a tolerance in
  `updateLivestock` and/or do not round the stored-forage draw down in
  `consumeStoredForage`.
- Move the cold uplift out of the `winterActive` block: apply
  `1 + coldUplift` to every species whenever `tMinC < 0` (or
  `stressIsDangerous(coldStressIndex(...), 'cold')`), and let the season only
  decide whether the base is stored forage or pasture.
- Expose `coldUpliftPct` and `upliftedFeedKgPerHead` in `get_winter_ration`
  for monogastrics as well as ruminants.
- Thread `dryCow` through the winter stored ration.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **uplift exists and is priced, but the cold path breaks itself.**
  F-01 blocks any winter-hardy herd; F-04 misses spring/fall freezes.
