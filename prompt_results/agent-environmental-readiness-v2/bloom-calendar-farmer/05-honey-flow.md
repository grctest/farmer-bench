# Honey flow

## Scope

does `apiaryBloomActive` and the bloom bonus translate into measurable daily honey gain?

## What works

- The single honey-gain equation lives in `src/farmbench/engine/bees.ts` (`createApiarySystem`) and `updateColony`:
  `nectarFlow = (daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1 - sitingHazard)) / 4 * water.nectarFactor`,
  then `honeyKg += nectarFlow * (population/10000) * (healthPct/100) * forageWeather`.
  `evidence: source-verified`.
- Bloom reaches that equation three ways: (a) seamed colony on a `BLOOM_CROPS` stand in `flowering`/`grain_fill` → `bloomMultiplier 1.25`; (b) seamed colony between blooms / cut → `FORAGE_DEARTH_FLOOR` 0.3; (c) unseamed colony in the wildflower window → 1, otherwise `WILDFLOWER_GAP_FACTOR` 0.55. `evidence: source-verified, runtime-probed` (P2).
- `settlementForageIndex` is weather/smoke/drought only (no bloom), so the published `forageIndex` and the tick's `bloomMultiplier` do not double-count bloom. `evidence: source-verified`.
- Measured one-day gains at day 150 (seed `bloom-probe-2`): bloom field + `near_bloom` 0.21040 kg; vegetative 0.05050; cut blackout 0.05050; bloom field + `yard` 0.18295; unseamed wildflower 0.16832; cut 45 days ago 0.21040. `evidence: runtime-probed` (P2).
- Full 365-day apiary-only sims (seed `bloom-probe-6`): peak honey kg 16.67 (bloom, near_bloom), 12.06 (bloom + cut at day 100), 10.63 (unseamed wildflower), 2.92 (vegetative); end-of-year health 92.6 / 75.6 / 70.4 / 42.0. Bloom is therefore consequential for both honey and colony health. `evidence: runtime-probed` (P6).
- Yellow/in-bloom crop outside the wildflower window still flows at the crop bonus inside the nectar season (day 235 in P3: 0.13676 kg/day with `apiaryBloomActive` false), because the season gate is `inNectarSeason`, not `apiaryBloomActive`. `evidence: runtime-probed` (P3).

## What is broken or missing

1. **[Medium] `apiaryObservationProjection` hard-codes `blooming: true` in its gate breakdown.** `forageGates` therefore always reports `bloom: 1` in `manage_bees inspect`, even during a mow blackout or an out-of-season dearth (`src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`). `evidence: runtime-probed` (P11).
2. **[Low] `forageGateFactors.bloom` uses the calendar only in `observe-views`** (`blooming: apiaryBloomActive(clock.day)`), so `get_observation` reports the 0.3 bloom gate on a day when the tick applies 1.25. `evidence: runtime-probed` (P11).
3. **[Low] `forage_report` accepts caller-supplied weather and `blooming` overrides** inside `manageBeesForageReport`. That is useful as a calculator but lets an agent print an arbitrary index; its defaults fall back to real weather only when `tMaxC` is omitted. No state is mutated. `evidence: source-verified`.
4. **[Low] `apiaryBloomActive` gates on day 1..365 but the tick's season gate is the catalog window**, which is slightly wider (60–240) than the wildflower windows (46–229). An unseamed colony on days 230–240 pays 0.55 with no wildflower bloom; that is consistent, but the readouts never explain the mismatch. `evidence: source-verified`.

## Status

- Evidence classes: `doc-verified (livestock.md, environmental-systems.md)`, `source-verified`, `runtime-probed`.
- Outcome: **Live and consequential**; the gate-breakdown inconsistency is fix F5.
