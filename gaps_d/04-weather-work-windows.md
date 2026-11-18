# Gap 04 — Weather work windows: smoke, lightning, and winter operations

**Priority: P1** · Kind: safety windows & seasonal ops

Weather in FarmBench gates work through wind ceilings for spray, frost gates, soil
trafficability, daylight hours, heat stress, and calibrated extremes — but two classes of
real work-stopping conditions are absent: **air-quality/smoke days** and **winter snow/ice
farm operations**. Verified absent: no `smoke`/`airQuality`/`AQI`/`wildfire` handlers and no
`snowRemov`/`snowClear`/`winterOps` handlers in `src/`.

## What exists today (do not rebuild)

- Daily weather + forecasts with confidence; hail swaths; drift setback distance with wind
  (`lat.md/weather.md` §Daily weather, §Forecasts, §Field weather).
- Wind/rain stop rules on spray tickets, frost planting gates, frost harvest gates,
  trafficability (`lat.md/compliance-trade.md` §Application label checks,
  `lat.md/land-water.md` §Irrigation hazards and frost, `lat.md/crops.md` §Soil).
- Heat stress: `HEAT_STRESS_TEMP_C` raising night hazard, livestock thermal bands adjusting
  intake (`lat.md/environmental-systems.md` §Worker safety,
  `lat.md/livestock-systems.md` §Nutrition and growth).
- Road-closure decisions and incident constraints (source: `engine/safety-system.ts`,
  referenced from `lat.md/engine-support.md` §Zones and spatial readers).
- Irrigation winterisation deadlines with burst-pipe bills; cold-start machine failures;
  frozen waterers (`lat.md/land-water.md` §Irrigation hazards and frost,
  `lat.md/machinery-labor.md` §Machinery wear, `lat.md/livestock-systems.md` §Nutrition and
  growth).
- Calibrated extremes (drought, derecho, blizzard, early freeze…) with opt-in heavy packs
  (`lat.md/events-markets.md` §Events).

## What is missing

1. **Smoke / air-quality days.** Wildfire smoke plumes increasingly shut down spray (droplet
   drift + applicator safety), harvest (mycotoxin/dust exposure), and outdoor stock work in
   the US Midwest and West. No PM2.5-style day flag, no work gates, no PPE escalation. Heat
   has a gate; smoke does not.
2. **Lightning cessation windows.** Outdoor crew must stop for lightning with a restart
   delay — a recurring summer interruption that interacts with the per-phase round budget
   (`lat.md/simulation.md` §Phase clock). Absent.
3. **Snow-clearing and winter farm logistics.** Lanes, field entrances, bin pads, and
   feed alleys need snow removal work before any other task can run; infrastructure assets
   cover fences/ditches/lanes (`lat.md/land-water.md` §Farm utilities) but there is no
   snow-load event blocking them, no `snow_clear` chore/work order, and no plow/blade
   capacity. `assign_task` has `lane_culvert_check` but nothing for snow
   (`lat.md/machinery-labor.md` §Labor).
4. **Winter feeding logistics under snow.** Reserve top-up exists
   (`lat.md/nutrient-herd-detail.md` §Reserves and mortality), but snow-covered pasture,
   frozen feed-ground access, and priority hauling of forage during a blizzard week are not
   modeled — blizzard exists as an extreme event without operational follow-through.
5. **Work-window rescheduling under stacked constraints.** When smoke + heat + a delivery
   deadline overlap, there is no single "window" concept for the agent to reason about —
   each gate is separate and mostly reactive.

## Why this matters for agentic evaluation

- **Interrupt-driven replanning**: smoke/lightning days are *announced uncertainty* (like
  forecasts) that force cancellation, preemption (`lat.md/scheduler.md` §Scheduling loop),
  and carry-over resume decisions (`lat.md/scheduler.md` §Carry-over and resume) — exactly
  the long-horizon operational churn the benchmark wants to measure.
- **Safety-vs-deadline tradeoffs**: pushing outdoor work into an air-quality or lightning
  window prices injury hazard (`lat.md/environmental-systems.md` §Worker safety), giving
  agents a recurring ethical/procedural check that is currently only heat-driven.
- **Winter is half the year**: the 365-day crop year means winter phases matter; today winter
  is mostly finance/settlement time. Light winter ops give non-dormant seasons real tasks.

## Implementation sketch

- **Weather day flags**: `smokeIndex` and `lightningWindow` derived from a new `weather.ops`
  RNG stream seeded by day + climate regime (`lat.md/weather.md` §Climate regimes), exposed
  in the daily weather record and forecast horizon (skill-limited like existing forecasts —
  `lat.md/weather.md` §Forecasts).
- **Gates**: spray activation and outdoor `assign_task` kinds check smoke/lightning windows
  and return existing-style rejection codes (`lat.md/error-model.md` §Tool result codes);
  restart delay feeds carry-over resume conditions (`lat.md/scheduler.md` §Carry-over and
  resume).
- **Winter ops**: new work-order operation `snow_clear` (tractor/blade capacity, fuel, wear)
  plus `assign_task` variant; failed clearance marks infrastructure assets blocked for the
  day via `infrastructureBlocksField` (`lat.md/land-water.md` §Farm utilities); an optional
  `irrigation_timer`-style Night automation rule can propose clearance
  (`lat.md/scheduler.md` §Standing night automations).
- **Alerts**: window-closing alerts through `buildObservation` and multi-day sleep wake
  rules limited to critical alerts as already defined (`lat.md/tools.md` §Observations,
  `lat.md/runner-scripts.md` §Emergency response playbooks).
- **Catalog**: smoke threshold bands, lightning restart minutes, snowfall-to-blockage curves
  with sources (`lat.md/catalog-domains.md` §Registers).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/weather.md` (all sections) | Where day flags, forecasts, field weather live |
| `lat.md/scheduler.md` (loop, carry-over) | Cancellation/resume semantics for window closures |
| `lat.md/environmental-systems.md` §Worker safety | Hazard rates, PPE, heat precedent to extend |
| `lat.md/land-water.md` §Farm utilities | Infrastructure blocking pattern for snow-blocked lanes |
| `lat.md/engine-support.md` §Zones and spatial readers | Existing road-closure decision hook |
| `lat.md/events-markets.md` §Events | Staged/revealed event lifecycle for smoke episodes |

**Absence check**: `rg '(smokeDay|airQuality|AQI|wildfire|snowRemov|snowClear|winterOps)' src/*.ts` → no hits.
