# Stage 6 - Greenhouse parallel

**Contract:** does greenhouse humidity drive a real disease factor for covered crops?

**Result:** yes at source level. Under-cover humidity is a persisted state that drifts from outside
humidity and the target setpoint, converts to a disease multiplier above 78% RH, and reaches crop
quality settlement. The `manage_greenhouse` tool can set mode, setpoint and target humidity, and
beneficial releases reduce the factor. The weather source inside the greenhouse helpers bypasses the
regime-aware resolver (HL-04). No runtime probe was run.

## Source chain

- Enable/control: `enableGreenhouseClimate` (`greenhouse-climate.ts:108-...`), `setGreenhouseClimate`
  (`greenhouse-climate.ts:167-212`), exposed by `manage_greenhouse`
  (`src/farmbench/tools/registry/greenhouse.ts:44-...`, actions `enable`, `disable`, `service`,
  `climate`, `scout`, `beneficials`).
- Defaults: mode `closed`, setpoint 18 C, humidity 70%, target 70% (`greenhouse-climate.ts:120-132`);
  `MOLD_HUMIDITY_THRESHOLD = 78` (`greenhouse-climate.ts:28`); energy 400/2,400/800 cents per night
  for vent/heat/closed (`greenhouse-climate.ts:20-24`).
- Night integration: `advanceGreenhouseNight` (`greenhouse-climate.ts:390-495`) reads
  `dailyWeather(seed, clock.day)` (`greenhouse-climate.ts:432`), derives outside humidity
  (`greenhouse-climate.ts:441`), drifts
  `humidity += (target - humidity)*0.25 + (outside - humidity)*exchange + (faulted ? 6 : 0)`
  (`greenhouse-climate.ts:443-453`), charges energy (`greenhouse-climate.ts:454-462`) and persists the
  new humidity/degree hours (`greenhouse-climate.ts:465-472`).
- Disease factor: `greenhouseDiseaseFactor` (`greenhouse-climate.ts:215-227`) is 1 at or below 78%,
  else `1 + min(1,(RH-78)/20) - min(0.5, releases*0.15)`, floored at 1.
  `greenhouseDiseaseFactorForDay` (`greenhouse-climate.ts:234-254`) blends inside RH with live
  outside RH at exchange 0.35 (vent) or 0.12. `greenhouseSettlementDiseaseFactor`
  (`greenhouse-climate.ts:265-289`) adds a heat-night degree-hour term for settlement.
- Settlement: `agronomy.ts:1694-1701` passes the settlement factor as `diseaseFactor` into
  `fieldPestQuality`; `observe-views.ts:3099-3120` publishes humidity, mode, setpoint, target,
  degree hours, sticky count, releases, disease factor and an enabling tool.
- Alerts: `greenhouseAlerts` (`greenhouse-climate.ts:665-723`) raise high-humidity, fault, sticky
  pest and scout-due alerts.

## What works

- Humidity is a real state variable, not a constant: it converges to a blend of target and outside
  humidity, so a wet spell raises it and venting exchanges faster (`greenhouse-climate.ts:443-453`).
- It is consequential: above 78% the factor rises up to +1.0, is a divisor on quality
  (`agronomy.ts:1030-1031`), and is visible before it bites (`observe-views.ts:3111-3114`).
- The agent has controls that change it: mode, target humidity (`manage_greenhouse action=climate`),
  beneficial releases (each -0.15, capped -0.5), and fault service.
- Energy costs make the climate decision economic (2,400 cents/night to heat).

## What is broken or missing

1. **HL-04 - regime-blind weather.** `advanceGreenhouseNight` (`greenhouse-climate.ts:432`),
   `greenhouseDiseaseFactorForDay` (`greenhouse-climate.ts:243`) and
   `greenhouseSettlementDiseaseFactor` (`greenhouse-climate.ts:277`) call `dailyWeather(seed, day)`
   directly. The rest of the farm resolves weather through `weatherForStateRead`
   (`src/farmbench/engine/weather.ts:2035-2067`), which applies the active regime. Under a wet or
   heat regime the greenhouse sees neutral weather, so its humidity and disease factor can disagree
   with the field weather the agent reads.
2. **The high-humidity alert has no enabling tool.** `greenhouseAlerts` raises
   `greenhouse:humidity:<field>` without `enablingTool` (`greenhouse-climate.ts:682-690`), while the
   observation greenhouse view names `manage_greenhouse action=climate`. The agent gets an alert it
   cannot route.
3. **Humidity target has no upper safety check against the mold threshold.** `targetHumidityPct` may
   be set above 78, which guarantees disease pressure once humidity converges; nothing warns.
4. **Only protected structures with the seam participate.** Fields without `greenhouseClimate` keep
   the flat frost buffer and get no humidity disease at all, which is documented but means the stage
   is opt-in.

## Fix

- HL-04: thread the resolved `DailyWeather` (or `state.climate` + `yearIndex`) into the greenhouse
  night and both disease helpers instead of re-drawing from the seed; keep the neutral-regime output
  bit-identical.
- Add `enablingTool: 'manage_greenhouse action=climate'` to the humidity alert.
- Warn (or clamp) when `targetHumidityPct` exceeds `MOLD_HUMIDITY_THRESHOLD`.

## Regression scenarios

- **Positive:** under a `wet` regime on the same seed/day, the greenhouse humidity and disease
  factor are higher than under neutral, and a target humidity of 85 produces a disease factor > 1.
- **Negative:** with a neutral regime (no persisted climate), the night humidity, energy charge and
  disease factor reproduce today's values; a beneficial release still reduces the factor by 0.15.
