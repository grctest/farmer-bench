# Stage 5 — Feed reserves and drought mortality

## Scope

Do cover days track feed/water reserves, and does drought-driven shortfall settle as real mortality (not cosmetic)?

## What the design says

- `lat.md/nutrient-herd-detail.md` (Reserves and mortality): `reserveCoverageDays` projects days of cover; `dailyMortality` applies shortage mortality; live mortality settles only through `settleMortality`; herd death rounds head loss up only at rates ≥ 0.5.
- `lat.md/livestock.md` (Herds): `updateLivestock` runs in the live daily path; `settleMortality` is the settlement authority.

## What the code does

- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` — cover days from usable reserve / daily need.
- Deficit sufficiency: `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` computes
  - `feedSufficiency = (pastureFeedKgPerHead + reserveIntakePerHead) / feedNeedPerHead` (reserve intake = `feedNeed − pasture`, capped by usable `feedReserveKg * feedQuality`),
  - `waterSufficiency = (waterReserveL * waterAvailability) / head / waterNeedPerHead` (drought-adjusted need).
- Settlement: `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` runs only on the night pass; `dailyMortality` adds shortfall rates; `updateLivestock` adds `shortfallMortalityRate = (1 - feedSufficiency) * 0.02 + (1 - waterSufficiency) * 0.035`, marks `starved`, drops `healthPct` by 2.5 and rounds head loss up when starved.
- Reserve draw: `updateLivestock` consumes usable feed (`feedConsumedKg`) and water (`waterConsumedL`), preserving frozen/undrinkable water in the physical reserve.
- Reserve quality: `feedQualityFromValue` (30 c/kg nominal), `waterFreezeFraction` (freezes up to 75% below −5 °C, all below −15 °C unless heated), `waterQualityFromTest` (nitrate/salinity).

## Probe evidence (fixed seed)

- 10-head feedlot with ample feed, water reserve 350 L (enough for ~2 nights normal), 4 night ticks:
  - No drought: health 96.26, head 10.
  - Active `drought`: health 91.29, head 10.
  - Both water reserves ended at 0; the drought arm crossed the shortfall threshold sooner and lost condition/health.
- Fully starved arms (0 L / 0 kg) lose 2 of 10 head in 5 days in both arms (the shortfall mortality applies once sufficiency is zero; the drought multiplier changes when that point is reached, not the zero-sufficiency outcome).

## What works

- Feed and water reserves are consumed in the live tick against the drought-adjusted need.
- Shortfall drives real condition/health loss and integer head loss through `settleMortality`; dead head is settled in the ledger.
- Reserve quality (mould, freezing, nitrate) is applied.

## What is broken or missing

1. **Water cover days reported in status are not drought-adjusted** (F3): the tick uses 1.5x need but `get_herd_status`/observation report cover from base need, so the agent thinks it has ~50% more water cover than it does. This is the most operationally dangerous read error for the persona.
2. **`severe_drought` never triggers the shortfall path** (F1).
3. **`reserveAlerts` never emits a water-cover alert.** `src/farmbench/engine/livestock-reserves.ts#reserveAlerts` pushes feed-cover, frozen-water and condition alerts, but not the `water under one day` alert that `reserveQualityReport` itself computes; water shortfall is only surfaced indirectly via `nutrition.thirstTier`.
4. Calibration note: `settleMortality`'s shortfall terms (2% feed / 3.5% water per night at zero sufficiency) mean a 7-day `drought` event with empty reserves can kill a herd, but the brief event window is the dominant limit (see F1/Stage 2).

## Fixes

- Pass drought-adjusted daily water need to `reserveQualityReport` in `foundation.ts` and `observe-alerts.ts` (F3), then cover days and alerts agree with the tick.
- Add a `water under one day` `reserveAlerts` entry mirroring the feed alert, with `enablingTool: 'manage_water'`.
- Fix `severe_drought` wiring (F1).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: settlement works; water cover reporting understates drought demand.
