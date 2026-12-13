# Findings and fixes - ambient humidity aeration (fresh audit)

Source-first audit of current `src/`. Every finding is **source-verified**; runtime behavior was
**not re-probed** in this batch.

Severity counts: **Critical 0, High 0, Medium 3, Low 4.**

---

## AHA-01 - Heat-damage dockage is unreachable in the live path

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/drying.ts#heatDamageShare` (returns 0 at
  `dryingTempC <= MAX_DRYING_AIR_TEMP_C` 60), `#effectiveDryingAirTempC` (defaults to 60),
  `src/farmbench/tools/registry/storage.ts` `dry_batch` handler (uses
  `effectiveDryingAirTempC(asRecord(persistedDryer))` and ignores caller `dryingTempC`).
- Why: nothing writes `dryer.airTemperatureC`, so the effective temperature is exactly the 60 C
  ceiling and the heat share is always 0; the stage "does over-drying dock grade" cannot happen.
- Exact fix: add a bounded dryer temperature control (or default the persisted dryer below the
  ceiling) and quote the expected heat-damage share before the batch.
- Positive regression: a dryer set above 60 C produces a heat share and a lower settled grade; a
  dry-bean batch above 35 C does too.
- Negative regression: at or below the ceiling the share stays 0 and the settled grade is unchanged.

## AHA-02 - Equilibrium is a generic provisional formula and aeration can wet grain unguarded

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`,
  `#aeratedMoisturePct`, `#aerateGrainLot`.
- Why: the equilibrium is `4 + RH*0.18 + (20-T)*0.02` with no crop-specific isotherm, so every
  grain shares one curve. When ambient equilibrium exceeds lot moisture the aeration call raises
  moisture, still charges the fan, and gives no warning or refusal; the lot becomes more
  spoilage-prone.
- Exact fix: use per-crop EMC from the grain-handling profiles and publish/refuse a wetting run
  (`equilibrium > lot.moisturePct`) with the projected moisture.
- Positive regression: on a humid day the tool reports `wetting: true` (or refuses) and the lot moisture does not silently rise.
- Negative regression: on a drying day the exponential approach and settlement are unchanged.

## AHA-03 - The paired profit lens is a lot-value proxy

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/runner/lifecycle-drivers-environmental.ts`
  (`lotLens('ambient-humidity-aeration-farmer', 'grain lot storage value', ...)`).
- Why: the counterfactual patches lot value and grade rather than running aerate-on-good-air vs
  aerate-on-bad-air (or aeration vs drying) over a season, so the "weather-aware" claim is not
  evidenced.
- Exact fix: add a paired driver/test on one seed asserting terminal NAV/cash and final grades for
  the two aeration strategies.
- Positive regression: good-air aeration ends ahead of humid-day aeration.
- Negative regression: the existing lot lens is unchanged.

## AHA-04 - The engine aeration boundary accepts caller-supplied air and fan cost

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/drying.ts#AerateGrainInput`, `#aerateGrainLot`.
- Why: `airTemperatureC`, `relativeHumidityPct` and `fanCostCentsPerHour` are caller inputs; the
  current tool ignores and echoes air overrides and supplies constants, but any future caller
  could aerate with invented weather or a zero fan price.
- Exact fix: derive air from persisted weather inside `aerateGrainLot` (or require a state-derived
  air record) and keep the fan rate engine-owned.
- Positive regression: no caller can aerate with invented weather or a free fan.
- Negative regression: the current weather-derived tool path is unchanged.

## AHA-05 - A stale aeration equilibrium target can suppress mycotoxin risk

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` (`effectiveMoisturePct =
  min(moisturePct, equilibriumMoisturePct)`), `src/farmbench/tools/registry/storage.ts`
  (`withAerationMetadata` stamps `aerationEquilibriumTargetPct`).
- Why: a low equilibrium target from a past dry-day aeration is used as an upper bound on moisture
  forever; if the lot later rewets, the risk index understates it.
- Exact fix: treat the equilibrium target as valid only with the aeration's day/atmosphere stamp
  and expire it when the lot moisture rises above it.
- Positive regression: a rewetted lot returns to its true moisture-based risk.
- Negative regression: a freshly aerated dry lot keeps the lower risk.

## AHA-06 - Aeration air is regional daily-mean weather with no timing window

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/storage-logistics.ts#storageAirForDay`,
  `src/farmbench/tools/registry/storage.ts#storageWeather` (`weatherForRunDay`).
- Why: the air is `(tMinC+tMaxC)/2` and the daily RH for the region; the agent cannot time aeration
  to a cool dry night, and field-local microclimate is ignored.
- Exact fix: expose an hourly or morning/evening air split and resolve field-local weather.
- Positive regression: timing aeration changes the resulting moisture.
- Negative regression: the daily-mean behavior remains the default when no timing is requested.

## AHA-07 - `estimateDrying` and the live batch use different dryer capacity

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/drying.ts#estimateDrying`
  (`PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`) vs `src/farmbench/tools/registry/storage.ts`
  (`resolveDryer` from persisted state).
- Why: the estimate quoted to the agent can differ from the batch the tool actually accepts and
  dries.
- Exact fix: pass the resolved dryer capacity into `estimateDrying` (or have it read the same
  authority).
- Positive regression: the quoted hours and the executed batch agree.
- Negative regression: the default dryer keeps today's numbers.
