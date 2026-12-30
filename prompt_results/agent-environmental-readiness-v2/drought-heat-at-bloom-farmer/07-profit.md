# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward hedging drought and heat and punish
ignoring them, or are extreme regimes cosmetic?

## What works

- **Deterministic world and scoring exist.** The grain/weather stream,
  `createRun` seed publication (`lat.md/weather.md#Seed and rate authority`) and
  NAV scoring (`lat.md/scoring.md`) make a year replayable.
- **Drought has a real, measurable economic edge.** The drought→honey path is
  live (see [03-nectar-desiccation.md](03-nectar-desiccation.md)) and the
  contract settlement drops to the 40 % floor (see
  [05-pollination-contracts.md](05-pollination-contracts.md)), so a drought
  year does move cash.
- **A hedging surface exists.** Hive placement (`near_bloom` 1.15 factor),
  moving hives, water reserve, feeding, and pollination contracts are all
  public tools; the agent can site hives on flowering fields and sell
  pollination services.

## What is broken or missing for an AI agent

1. **The audit seed exercises neither hazard.** Seed `1` resolves to a
   `neutral` regime, **no** drought event triggers in 365 days, the heat dome
   is **not armed**, and the max hot-day streak is 2 (day 151). So a fixed-seed
   `--seed 1` year is effectively a clean control year; ignoring drought and
   heat is not punished at all. Evidence: runtime-probed.
2. **The hazards are rare across seeds.**
   - 200-seed sweep: regime distribution neutral 125, drought 25, wet 15,
     heat 19, cool 16.
   - Drought event: roll probability ~12 % per year (0 triggers on seed 1).
   - Heat dome: 29/200 seeds armed, only **3/200** reach the 5-day streak
     (~1.5 %) — the arming × streak conjunction makes the dome effectively
     cosmetic for most fixed seeds. Evidence: runtime-probed.
3. **The fixed-seed year cannot be steered toward the stress.** There is no
   public tool to set a climate regime (see
   [02-regime-application.md](02-regime-application.md)) and the shipped
   `drought-year` scenario seed is actually `wet` (no event, no dome), while
   `heat-dome-year` has a drought regime and a firing dome. The weather-extremes
   pack's standard arm therefore does not exercise drought. Evidence:
   runtime-probed.
4. **An active heat dome has zero apiary cash effect.** The 240-day engine
   replay gave 9.45 kg honey with and without a day-150 heat dome; the apiary
   tick never sees the uplift (see [04-anthesis-heat.md](04-anthesis-heat.md)).
5. **The drought event's profit impact is small and one-sided.** The same
   240-day replay: baseline 9.45 kg honey over the nectar season vs 9.03 kg
   with a day-150 drought event (−0.42 kg, −4.4 %), with no colony health loss
   (99.5 → 99.5) because `forageDearthTicks` never exceeds the 28-tick grace.
   At the catalog honey price this is only a few dollars per hive per year;
   with 30 hives (the catalog cap, 30 in
   `src/farmbench/catalog/data/apiary/apiary.json`) it is tens of dollars in
   NAV. That may be too small a penalty to reward real hedging.
6. **Anthesis heat pays nothing to the beekeeper.** Because anthesis heat never
   reduces pollination service, honey or contract settlement, there is no
   bee-side profit lever tied to bloom-time heat. The only profit exposure is
   the farm's own crop yield, which the persona explicitly does not run for
   sale.

## How to fix it

- Widen the calibration so a dry regime (not just a drought event) produces a
  meaningful nectar cut, and lengthen/strengthen the drought event's effect
  (health debit, or a larger honey loss) so the annual NAV delta is material.
- Increase the heat-dome reachability or let the extreme pack select the hazard
  deterministically; fix the `drought-year` scenario seed/driver so the
  standard arm actually has a drought.
- Make bloom-time heat reach the bee economy: multiply pollination service and
  contract settlement by `floweringHeatFactor` (see
  [04-anthesis-heat.md](04-anthesis-heat.md)).
- Add an in-run regime/forecast tool or scenario option so an agent (and the
  audit) can test the dry/hot regime on a fixed seed.
- Add a benchmark/audit seed set that includes a guaranteed drought and a
  guaranteed heat-dome-at-bloom year; do not use a seed where both are absent.

## References

- `lat.md/scoring.md` — NAV and outcomes
- `lat.md/weather.md` — climate regimes, seed authority, extreme probabilities
- `lat.md/events-markets.md` — event probabilities and impact bands
- `lat.md/livestock.md` — apiary economics and honey
- `lat.md/environmental-systems.md` — environmental readiness integration
- Source: `weather.ts`, `events.ts`, `calibrated-weather.ts`, `bees.ts`,
  `scenario-library.ts`, `catalog/data/apiary/apiary.json`
