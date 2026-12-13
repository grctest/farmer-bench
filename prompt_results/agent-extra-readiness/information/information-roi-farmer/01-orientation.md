# Stage 1 - Orientation

Verdict: **works**. Purchasable information tools, their costs and enabling actions are visible before spending.

## What the stage promises

The status view surfaces purchasable info tools, their costs and enabling
actions before any spend.

## What the code does

- `get_value_of_information`
  (`src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`, 95-214)
  returns a `pricing` block that lists, with `enablingTool`:
  - sensors with catalog cost and install hours (`buy_sensor`, 170-180);
  - subscriptions with cost, hours and duration (`subscribe`, 181-191);
  - per-field scouting cost and hours (`scout_field_visit`, 192-206);
  - existing trials with cost and hours (`run_strip_trial`, 207-213);
  - `forecast: { enablingTool: 'submit_forecast' }` (212).
- The info slice in `buildObservation` publishes subscriptions and the advice
  enabling tool (`src/farmbench/engine/observe.ts:3430-3525`), and
  `get_info_network` adds the sensor/subscription/event catalog
  (`src/farmbench/tools/registry/info-economy.ts:130-180`).

## What works

- Costs are catalog-derived, not caller-supplied, and the enabling tool is named
  per line.
- The agent can price a purchase before making it.

## What is missing

- The readout prices only *existing* trials for `run_strip_trial`; it does not
  quote the design cost (replicates/years) before a trial exists (IR-04).
- It does not show that a free scouting walk exists beside the paid visit
  (IR-01).

Runtime: **not re-probed**.
