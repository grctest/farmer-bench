# Findings and fixes - summer heat-spike farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 0, Medium 4, Low 3.

---

## SHS-01 - Published spike band duplicates engine constants as literals

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/observe-views.ts` defines
  `HEAT_SPIKE_PUBLISHED_PROBABILITY_PCT = 5`, `..._MIN_UPLIFT_C = 5`, `..._MAX_UPLIFT_C = 9`
  (lines 551-553) and publishes them at lines 830-838 and 1854-1861; the engine values are
  `HEAT_SPIKE_PROBABILITY = 0.05`, `HEAT_SPIKE_MIN_UPLIFT_C = 5`, `HEAT_SPIKE_MAX_UPLIFT_C = 9`
  (`src/farmbench/engine/weather.ts`, lines 219-223). The published basis string names
  `dailyWeather`, which does not contain the draw.
- **Why it matters:** two sources of truth for the agent-facing band; a calibration change
  in weather silently leaves the readout stale.
- **Exact fix:** import the weather constants in `observe-views.ts` (multiply probability by
  100 for display) and correct the basis to `weather.ts#heatSpikeUpliftC applied by
  applyClimateRegime`.
- **Positive regression:** changing `HEAT_SPIKE_MAX_UPLIFT_C` changes the published band.
- **Negative regression:** current values display identically.

---

## SHS-02 - Spike is regime-blind and uncoordinated with the heat dome

- **Severity:** Medium
- **Evidence:** `heatSpikeUpliftC` (`src/farmbench/engine/weather.ts`, lines 1340-1351)
  draws at a constant 0.05, independent of `climateRegimeForYear` and of
  `heatDomeArmedForYear` (`src/farmbench/engine/events.ts`). Both the dome impact and the
  spike can apply on the same day with no combined cap.
- **Why it matters:** a `heat` regime or an armed dome does not change the routine spike
  odds, and stacking can produce an uncalibrated double heat event.
- **Exact fix:** scale the probability by the regime (e.g. 0.03 neutral, 0.10 heat/drought)
  and cap the combined uplift (spike + dome) at a published maximum.
- **Positive regression:** a heat-regime year draws spikes more often than neutral.
- **Negative regression:** neutral years keep 0.05.

---

## SHS-03 - No spike toggle or paired spike/no-spike lens

- **Severity:** Medium
- **Evidence:** no `heatSpike` option exists in `src/farmbench/engine/run-config.ts`; the draw is keyed by seed/day only (weather.ts lines 1340-1351); no runner lens fixes it.
- **Why it matters:** the profit stage cannot attribute a loss to the spike; comparing seeds confounds every other draw.
- **Exact fix:** add `heatSpikeMode: 'seeded' | 'off' | { upliftC }` to run config, thread it into `heatSpikeUpliftC`, publish it in the observation, and add a two-arm lens on one seed.
- **Positive regression:** `fixed:8` adds exactly 8 C on every summer day.
- **Negative regression:** `seeded` is bit-identical to today.

---

## SHS-04 - Worker heat has no live alert and no heat-specific mitigation

- **Severity:** Medium
- **Evidence:** `heatInjuryFactor(tMaxC)` multiplies the Night injury rate
  (`src/farmbench/engine/labor-system.ts`, lines 294-296 and 833-842). The enabling-tool map
  has a `heat_safety` -> `buy_ppe` branch (`observe-alerts.ts`, line 4022), but no alert
  with that id is emitted anywhere; PPE is applied inside `safetyIncidentRate` before the
  heat multiplier, so it cannot reduce it.
- **Why it matters:** the worker-safety half of the lens is priced in the roll but invisible and unmitigable; the agent cannot act on it.
- **Exact fix:** emit a `heat_safety` alert when `heatInjuryFactor(tMaxC) > 1` with
  `buy_ppe` plus a shade/water-break action as enabling tools; apply PPE (or a scheduled
  break) to the heat multiplier itself.
- **Positive regression:** a 35 C night produces an alert with two enabling tools.
- **Negative regression:** below 32 C no alert and no factor change.

---

## SHS-05 - `dailyWeather` excludes the spike, so direct callers miss it

- **Severity:** Low
- **Evidence:** the uplift is applied only in `applyClimateRegime`/`applyClimateRegimeState`
  (`src/farmbench/engine/weather.ts`, lines 1401 and 1947); `dailyWeather` (lines 374-...) has
  no spike. Direct callers include `greenhouseDiseaseFactorForDay`
  (`greenhouse-climate.ts`, line 243), `transplantWeatherFactor` (`transplants.ts`, line 347)
  and the egg-storage readout (`species-husbandry.ts`).
- **Why it matters:** the same day can be a spike day for crops and a normal day for the greenhouse or nursery, an inconsistent world.
- **Exact fix:** move the spike into `dailyWeather` (or have every caller use
  `weatherForRunDay` with the run seed) so one day resolves once.
- **Positive regression:** all callers agree on the day's tMax.
- **Negative regression:** regime-aware callers are unchanged in value.

---

## SHS-06 - Heat injury factor is unbounded and ignores humidity

- **Severity:** Low
- **Evidence:** `heatInjuryFactor` (`src/farmbench/engine/safety-system.ts`, lines 73-76) is
  `1 + max(0, tMaxC - 32) * 0.08`, with no cap and no RH input, while livestock heat stress
  uses a THI with humidity (`src/farmbench/engine/livestock-depth.ts`, lines 267-281).
- **Why it matters:** at 50 C the factor is 2.44 with no saturation, and a humid 32 C day (far more dangerous) scores 1.0.
- **Exact fix:** cap the factor (e.g. 1.8) and include relative humidity through a WBGT-like index shared with the livestock THI helper.
- **Positive regression:** a humid 32 C day scores above 1 and a 50 C day is capped.
- **Negative regression:** a dry 32 C day stays 1.

---

## SHS-07 - Minimum-temperature uplift is not published

- **Severity:** Low
- **Evidence:** the band publishes only `minUpliftC: 5`, `maxUpliftC: 9`
  (`observe-views.ts`, lines 830-838), while `tMinC` receives 0.4x the uplift
  (`weather.ts`, lines 1407-1408).
- **Why it matters:** an agent planning frost-sensitive nights or livestock cooling cannot infer the night warming from the published band.
- **Exact fix:** publish `minNightUpliftC`/`maxNightUpliftC` (0.4x) or a `nightUpliftShare: 0.4` field sourced from one constant.
- **Positive regression:** the band shows both day and night uplifts.
- **Negative regression:** the day fields are unchanged.
