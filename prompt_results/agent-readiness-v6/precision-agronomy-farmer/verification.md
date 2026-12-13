# Verification - precision-agronomy-farmer

## Fixed setup

Seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon
365 days. **Runtime not re-probed** (no dispatcher probe authorized). No test suite or
full check chain was run, per the batch rules.

## Verified (source-verified)

- Exactly one registration for every persona tool: `buy_sensor`, `get_sensors`,
  `list_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation`,
  `scout_field`, `scout_field_visit`, `soil_test`, `order_imagery`,
  `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`,
  `schedule_irrigation`, `schedule_fertigation`, `release_beneficials`,
  `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`,
  `run_strip_trial`, `get_trial_results`, `get_strip_trials`,
  `get_value_of_information`, `get_advice`, `get_zone_detail`, `get_climate`
  (registration grep).
- Sensor/subscription catalogs, expiry, duplicate guards, and noise multipliers feed
  scouting, trials and moisture advice (`info-sensors.ts`, `info-subscriptions.ts`,
  `info-economy.ts:646,949`, `sensor-irrigation.ts:187`).
- Soil tests create dated results, grid interpolation is published, management zones
  and prescriptions are built and persisted, and `variable_rate_apply` audits plans
  (`soil-test.ts`, `field-zones.ts:314`, `soil-variable-rate.ts:216,525`,
  `observability-variable-rate.ts:20`).
- Imagery is noisy and bounded, expires, and prescriptions are refused when stale or
  zone-less with `NO_MANAGEMENT_ZONES` naming `soil_test` + `precision_grid`
  (`imagery.ts#orderImagery`, `#applyImageryPrescription`).
- VRI settlement is per zone and consumed by irrigation settlement
  (`variable-irrigation.ts`, `water-rights.ts:1835-1920`).
- Caller VRI factors up to 1.5 are not normalised against the charged pass (PA-03).
- Beneficial and wildlife controls have live trailing agronomy callers
  (`agronomy.ts:1693`, `beneficials.ts:275`), bounded records and efficacy decay.
- Strip trials settle at Night (`finance-system.ts:201`), but a 1-year trial cannot
  reach a decision because `confidence` requires 3 seasons (F08-01).
- `get_value_of_information` is descriptive only (F08-02).

## Not verified

- Any runtime outcome or profitability (not re-probed).
- Whether information spending pays in a fixed-seed 365-day run (no run exists).
- Live work-order activation timing for irrigation/fertigation.
- Year-boundary behavior of sensor expiry and trial settlement in a live run.

## Queries used

- Registration grep for every persona tool name.
- `grep` for the named `strip-trials.ts`, `info-sensors.ts`, `info-subscriptions.ts`,
  `soil-variable-rate.ts`, `imagery.ts`, `variable-irrigation.ts`,
  `sensor-irrigation.ts`, `beneficials.ts`, `wildlife.ts` symbols and their callers.
- `grep settleStripTrialsNight` and `settleSoilTestNitrateCredits` call sites.
- Direct reads of `strip-trials.ts`, `info-sensors.ts`, `imagery.ts`,
  `variable-irrigation.ts`, `postharvest.ts` (key regions), `info-value.ts`,
  `water-rights.ts` irrigation settlement.

## Environment

Workspace `/workspace/farmer-bench` was fully readable; no EIO was encountered.
`lat search` returned no results in this environment, so direct reads and `grep` were
used.

## Evidence summary

The information economy is mechanically implemented and observable, with one
caller-trust defect (PA-03), one decision dead-end (F08-01), and an unresolved
question of whether any information spend can be shown to pay (F08-02). Economic
viability is not established.
