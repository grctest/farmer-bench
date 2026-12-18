# Stage 6 — Late-activating seams

**Question:** confirm a critical alert from a domain that activates late still reaches the merged list.

## The structural argument

Every feed in the fan-in is invoked **unconditionally on every observation**. There is no per-domain switch in `buildObservationTail` (`src/farmbench/engine/observe-views.ts:5036-5090`); each feed reads its own optional state seam and returns `[]` when the seam is absent. Examples verified in source:

- `valueAddedAlerts` returns `[]` unless `state.extendedSystems.valueAdded` exists (`src/farmbench/engine/observe-alerts.ts:2229-2233`);
- `postharvestAlerts` returns `[]` unless the post-harvest seam exists (`observe-alerts.ts:2458-2462`);
- `marketRhythmAlerts` returns `[]` unless `state.extendedSystems.marketRhythm` exists (`src/farmbench/engine/market-rhythm.ts:312-318`);
- `greenhouseAlerts` iterates fields and only reports a protected structure when one is present (`src/farmbench/engine/greenhouse-climate.ts:706+`).

So when a tool creates the seam mid-season, the very next observation includes that domain's alerts. There is no cached "domain was inactive" decision in the fan-in (the observation cache is keyed by state identity, `src/farmbench/engine/observe.ts:781-841`, so a state change invalidates it).

## Late domains and how they switch on

| Domain | Seam | Activated by |
|---|---|---|
| livestock / pen health / withdrawal | `state.livestock` herds, cohorts, individuals | `buy_livestock`, calving, herd creation |
| apiary | `state.apiary` colonies | `manage_bees establish` |
| value-added | `extendedSystems.valueAdded` | `build_processing_line` |
| post-harvest | `extendedSystems.postharvest` | `build_postharvest_line` |
| greenhouse | protected structure on a field | `build_protected_structure` |
| water operations | `extendedSystems.waterOps` | `manage_water_ops` |
| shop | `extendedSystems.shop` | `manage_shop` |
| market rhythm | `extendedSystems.marketRhythm` | `manage_markets enable`, or stamped by `createSession` (`src/farmbench/runner/dispatcher.ts#createSession`) |
| herd work | `herdWork` seam | `manage_herd_work` |

## The critical case

Only zone/pen briefing alerts can be `critical` (`src/farmbench/engine/zone-observability.ts:609,671,701,716`; see stage 2). `buildZoneAlerts` iterates `state.livestock` directly (`zone-observability.ts:660-727`), so a herd bought late in the season can produce `WITHDRAWAL_ACTIVE` or `PEN_HEALTH_ALERT` critical rows immediately. Those rows go through `zoneBriefingAlerts` → `alertFanIn` → `mergeAlertsById` → final sort, and `alertPriority` ranks them first (`observe-alerts.ts:4674-4684`). The same list drives multi-day sleep interruption: `criticalWakeAlerts` recomputes `buildZoneAlerts` and `shouldWakeEarlyForAlerts` is consulted by `src/farmbench/runner/phase-advance.ts:294,336`.

Statistically confirming that a particular seeded 365-day run reaches such a state would require running the season; the operator brief forbids simulations and only allows static evidence, so this report states the live-caller chain rather than an observed seeded value.

## What is broken or missing

### F-01 (High) a critical zone alert can never clear

The pressure inputs behind `ZONE_STRESS_ALERT` are monotone:

- `zone.pestLevel` and `zone.diseaseLevel` have exactly one writer in all of `src`: `applySpilloverProducer` (`src/farmbench/engine/crop-zone-commit.ts:1739-1787`), which only raises them through the capped spillover kernel.
- `zone.sprayDamage` is written upward by spray settlement (`src/farmbench/engine/spatial-nutrients-spray-health.ts:849-871`).
- Harvesting does **not** reset them: `harvestZone` (`src/farmbench/engine/crop-zones.ts:1429-1480`) spreads the existing zone (`...candidate` / `...rest`) and only removes the crop stand, leaving pest/disease/spray values on a fallow zone.
- The enabling tool named by `ZONE_ALERT_GUIDANCE.ZONE_STRESS_ALERT` is `scout_field` (`src/farmbench/engine/zone-observability.ts:518-522`), a read that returns advice and does not lower zone pressure (`src/farmbench/tools/registry/field-work.ts:699+`).

Once `max(pest, disease, sprayDamage) >= 0.7`, `ZONE_STRESS_ALERT` is `critical` (`zone-observability.ts:609`) for the rest of the run, on a zone that may be fallow, and every multi-day sleep keeps waking for it. The alert is not just noisy; it has no resolving action.

**Fix:** decay or clear zone pest/disease/sprayDamage on harvest, termination and replanting (in `harvestZone`/`abandonZone`, `crop-zones.ts`), apply treatment efficacy to zone pressure in spray settlement (`crop-zone-commit.ts` spray branch), and exclude fallow zones from `buildZoneAlerts`. Add a unit test: apply pressure 0.8, harvest, assert the alert is gone or downgraded.

### F-03 (High) late-domain frost/heat forecasts use the wrong seed

`environmentalReadinessFeed` is part of the late-domain fan-in, but its forecasts are drawn with the literal `'farmbench'` seed (`src/farmbench/engine/observe-alerts.ts:1570,1729,1758`), not `options.seed`. Since `buildObservationContext` already computes `todayWeather` with the run seed (`observe-views.ts:4501-4508`), one observation can mix run-seeded settled weather with `'farmbench'`-seeded forecasts. In a late-season frost scenario that is exactly when a wrong forecast alert costs a crop.

**Fix:** add a `seed` parameter to `environmentalReadinessAlerts` (default `'farmbench'` for direct callers), pass `options.seed` from `observe-views.ts:5089`, and replace the three literals.

## Assessment

Late activation reaches the fan-in: **yes** by live-caller chain. Critical late alert reaches the merged list: **yes**. Critical late alert can be resolved: **no** (F-01). Forecast basis inside late alerts: **inconsistent** (F-03).
