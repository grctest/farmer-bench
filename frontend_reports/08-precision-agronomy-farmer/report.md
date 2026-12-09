# The precision-agronomy / data-driven crop farmer

## Verdict
**Playable with manual fallback.** Most precision tools are field-scoped and usable in Manual, but Guided offers no information purchases and zone, sensor, trial and order ids are never first-class, so the data edge is expert-only.

## Player loop
Scout and soil-test, build management zones and prescriptions, apply variable-rate fertilizer and irrigation, order imagery, buy sensors and subscriptions, consult specialists, release beneficials and control wildlife, run strip trials, harvest and sell, then judge whether information spending paid for itself.

## Required actions
- Orientation: `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, `get_observation`.
- Information investment: `buy_sensor`, `get_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation`.
- Ground truth: `scout_field`, `scout_field_visit`, `soil_test`, `get_management_zones`, `variable_rate_apply`.
- Imagery and irrigation: `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`.
- Targeted intervention: `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, normal crop work orders.
- Experiments: `run_strip_trial`, `get_trial_results`, `get_strip_trials`.
- Sale: `sell_spot`, `sell_direct`, `sign_marketing_contract`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Manual is the full tool browser; entity pickers exist only for the eight `TurnContext` lists (`observation.ts:193-212`). Fields are covered, so most precision tools work; zones, trials, sensors, imagery orders and prescriptions are not. The AI cockpit only launches a separate benchmark job.

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Field / zone / climate / advice / VOI | Partial - Check a field | Yes - `zoneId` not selectable for `get_zone_detail` | Logs only | No zone map |
| Buy sensor / subscribe / consult | No | Yes - sensor is field-scoped; subscription has no ids | No | No sensor coverage or freshness view |
| Scout / soil test | Yes | Yes | No | Soil-test result latency not tracked |
| Zones / prescription / VRA apply | No | Partial - `variable_rate_apply` field-scoped; zone ids hidden | No | Zones not selectable |
| Order imagery / apply prescription | No | Yes - field-scoped | No | No imagery status card |
| Variable irrigation / fertigation | Partial - Irrigate only | Yes - field-scoped | No | No per-zone rate view |
| Beneficials / wildlife control | No | Yes - field-scoped; beneficial lot id hidden | No | No pest-pressure readout |
| Strip trials / results | No | Partial - trial creation works; `trialId` has no picker | No | No confidence or decision view |
| Harvest / sell | Partial - Harvest; Sell redirects crops | Yes - `sell_spot`, `sell_direct` | Generic job only | No information-cost vs yield comparison |
| Advance | Yes | Yes | Yes | None |

## Critical gaps
- No precision dashboard: management zones, sensor coverage/freshness, imagery status, active trials and prescription history are separate raw tool outputs in the Inbox.
- `zoneId`, `trialId`, `sensorId`, `imageryOrderId` and `prescriptionId` are not entity options, so a specific record cannot be queried or re-used from its own form.
- Guided has no actions for buying sensors, subscribing, ordering imagery, applying a prescription, setting variable irrigation, releasing beneficials or running a trial; only generic scout/soil-test/irrigate exist.
- There is no value-of-information feedback: cost of sensors/subscriptions/trials is never paired with a yield or margin change.
- The Shop is unreachable and no seed/opening-scenario can be selected.

## Recommended UX
- Add a **Precision** panel: zone map with per-zone rates, sensor freshness, imagery orders, active trials with confidence intervals, prescription history and a VOI summary.
- Add zones, sensors, trials, imagery orders and prescriptions to `TurnContext` as entity options.
- Add Guided actions: Buy sensor, Subscribe, Order imagery, Apply prescription, Set variable irrigation, Release beneficials, Run trial.
- Link trial results to the next planting decision and show a "cost of information vs realized yield" line.
- Render zone detail when a field is selected on the farm board.
- Wire the Shop and add seed/opening-scenario controls.

## Priority
P2 - the tools are reachable by field, so the player can act, but the information enterprise is not legible without dedicated views.

## Acceptance script
1. Start a fixed-seed 365-day session.
2. Run a precision-grid soil test and confirm zones are created and listed.
3. Apply a variable-rate fertilizer prescription to the field.
4. Order imagery, read its status, and apply the imagery prescription.
5. Buy a sensor and start a subscription; confirm freshness and cash cost.
6. Run a strip trial and open its results from a trial picker.
7. Harvest and sell; compare information costs with the crop margin in one view.

## Core dependencies (out of scope)
- None: `buy_sensor`, `subscribe`, `manage_consultation`, `soil_test`, `variable_rate_apply`, `order_imagery`, `apply_imagery_prescription`, `set_variable_irrigation`, `release_beneficials`, `run_strip_trial` and `get_trial_results` are registered.
- F08-01 (a one-year strip trial never produces an in-year estimate) and the unpriced-noise half of F08-02 live in `src/farmbench` and are not re-audited here.
