# Stage 4 — Nectar collection

**Question:** does daily honey gain rise on optimal days and fall on bad days, or is it flat?

**Source-verified chain (`src/farmbench/engine/bees.ts`):**
- `:865-878` — daily pass resolves `weatherForRunDay`, nectar-season bounds from catalog (`apiary.json` `nectar_season_start_day = 60`, `end_day = 240`), drought severity from event/regime/dry-streak (`:908-918`), smoke index from work windows (`:919-923`).
- `:1061-1081` — per colony: `bloomBonusForField` over the live `cropStand.stage` and `lastForageCut` stamp; `bloomMultiplier = bonus.nectarMultiplier × (apiaryBloomActive(day) ? 1 : 0.55)`.
- `:1090-1098` — `forageWeather = forageIndex({wx..., blooming, smokeIndex, droughtSeverity})`.
- `:1100-1125` — `updateColony` receives `nectarFlow = (rules.daily_nectar_flow_kg × placementFactor × bloomMultiplier × (1-sitingHazard)/4) × water.nectarFactor` and `forageWeather: forageWeather × (1-sitingHazard)`.
- `updateColony` (`:325-348`) mutates `honeyKg += nectarFlow × (population/10000) × (healthPct/100) × forageWeather` — the index multiplies actual honey gain.
- `:1126-1135` — extended dearth (>28 ticks at dearth floor) debits health and population; `:1517` recomputes forage for reporting.

**Assessment:** Fully live, non-flat, and weather-calibrated. On an optimal 18–32 °C, dry, calm, blooming day the multiplier is 1; on a 35 °C day it is 0.2; on driving rain during bloom it is 0. No runtime probe run, so no seasonal kg total is claimed.

**Fix:** none for the gain path; see F2/F3 in findings for doc/comment precision.
