# Stage 4 — Weather and climate: good and bad

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** GDD units are canonical
Celsius with ×1.8 Fahrenheit scaling enforced at catalog load; crusting, waterlogging,
ET/Ky, flowering heat, green snap, hail, frost and disease all reach the persisted quality
channel. Smoke/leaf-wetness reaches a real disease gate, not only a notice.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| GDD 10/30 °C, 1425 °C-days, no vernalization | S | `catalog/data/crops/corn.json:4-10` |
| Fahrenheit scaling ×1.8, never ±32; ambiguous units rejected | S | `catalog/crops.ts#assertCanonicalGddUnits:54-84` |
| `crustingEmergenceLossFraction` live in decision + observation | S | `timing-curves.ts:363`; `crop-zones.ts:1287`; `observability.ts:1325` |
| `waterStressFactor`, `WATER_STRESS_KY` 0.4 V6–V12 / 1.5 VT–R1 | S | `engine/yield.ts#waterStressFactor:89`, `#WATER_STRESS_KY:190-197`, `#waterStressCropIdFor:202` |
| `floweringHeatYieldFactor` calibrated and consumed | S | `timing-curves.ts#floweringHeatYieldFactor:476`; `agronomy.ts:1304-1308` |
| `greenSnapFactor`, `hailDamageFactor`, `frostKillFactor`, `diseaseSeverityYieldFactor` | S | `timing-curves.ts:227,209`; `yield.ts:385,407` |
| `predictedFloweringDayFor` published to agent | S | `engine/phenology.ts:13`, `:227,363`; `observability.ts:303` |
| Smoke / leaf-wetness reaches disease pressure | S | `crop-zones.ts:1315-1342`; `agronomy.ts:928,1278`; `events.ts:480` |
| `crustingStandFactor` dead (helper drift) | S | `timing-curves.ts#crustingStandFactor:194` (F-CORN-03) |

## Full trace

- **Public tool / action + schema.** `get_field_status` (observe, `*`) publishes the
  weather/stand readouts (`tools/registry/observability.ts:182-376`);
  `get_forecast` / `get_climate` come from `tools/registry/observe.ts` and
  `advanced-systems.ts`; `manage_work_windows` from
  `tools/registry/work-windows.ts#workWindowToolEntries`. Schemas via
  `tools/registry.ts#exportToolSchemas:586`; aliases via
  `tools/registry-types.ts#normalizeToolArgKeys:276`.
- **Registration / availability predicate.** Single entry per name (`registry.ts:432`);
  all are `phase:'*'` or available from opening state (`availableToolsForState:498`).
- **Handler.** `getFieldStatus.invoke` maps `field.cropStand` weather effects
  (`observability.ts:295-305`); `predictedHarvestMoistureFor` (`:349`) and
  `establishmentBlockFor` (`:342`) add forward-looking views. Work-window handler merges
  smoke, lightning and trafficability into spray/harvest statuses
  (`engine/work-windows.ts#assessWorkWindow`).
- **Engine mutation.** `weather.ts#dailyWeather` + `#forecastWeather` generate seeded
  weather (`lat.md/weather.md:9-17`); `agronomy.ts#createAgronomySystem` computes
  `waterChannel` (ET/Ky), `thermalQuality` (frost + `floweringHeatFactor`), `pestQuality`
  and `physicalQuality` (hail/green snap) and writes them onto the stand at
  `agronomy.ts:1280-1319`. `climate.ts`/`phenology.ts#gddForDay` apply the ±1% GDD shift.
- **Scheduler / Night caller.** `engine/tick.ts#runTick:80` runs agronomy and weather
  systems each tick; `work-windows.ts#advanceWorkWindowNight` caches smoke/lightning;
  `events.ts#createEventSystem` rolls staged hazards; Night soil flux at `agronomy.ts:1363`.
- **Persisted state + invariants.** `field.cropStand.{waterStressKyStage,etDeficitFactor,
  floweringHotDays,hailDamagePct,frostDamagePct,leafWetnessHours,infectionPressure,
  crustLossPct}` (`observability.ts:295-305`); `validateDailyWeather` rejects out-of-range
  values (`weather.ts`); `assertStateInvariants:89` guards commit.
- **Observation / alert.** `workWindowAlerts` and `observe-alerts.ts#namedDeadlines` feed
  `buildObservation` (`engine/observe.ts#buildObservation:1669`); rejection codes are
  typed via `tools/tool-codes.ts#classifyToolError`.
- **Ledger / NAV settlement.** Weather damage reaches yield and grade through
  `engine/crop-completion.ts` harvest settlement and `engine/yield.ts#harvestedYield`,
  then cash through the stage-10 sale paths. Standing-crop value uses the same quality
  (`crop-valuation.ts#growingCropValueCents`).
- **Exact symbols.** `catalog/crops.ts:54`; `timing-curves.ts:194,227,209,363,425,476`;
  `yield.ts:89,190,202,385,407`; `agronomy.ts:928,1278,1280-1319`; `phenology.ts:13,227`;
  `observability.ts:295-305,1325`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (weather truth reaches quality;
`crustingStandFactor` is dead but superseded) · Observable+recoverable ✓ · Settled+durable ✓ ·
Repeatable+economical — not runtime-probed.
