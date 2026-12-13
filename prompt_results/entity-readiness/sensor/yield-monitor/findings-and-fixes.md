# Findings and fixes

Ten findings: **0 Critical · 1 High · 4 Medium · 5 Low**. Every entry names an exact source symbol
and a positive and negative regression scenario. No source, test, catalog, config or `lat.md` file
was modified by this audit.

## YM-01 (High) — Advertised per-pass yield observations do not exist

- Evidence: description "Per-pass yield and stand observations; makes strip-trial results more
  precise" (`info-sensors.ts:68-69`); no sensor read in `harvest.ts`, `harvest-summary.ts` or
  `crop-completion-harvest.ts`; no `perPass`/`yieldObservation` symbol under `src/farmbench`; the
  monitor's only live effects are the generic `field_sensor` kind in scouting and strip-trial plot
  noise (`info-economy.ts:646-655`, `946-971`; `strip-trials.ts:464`).
- Impact: an agent buying the monitor for per-pass yield data gets nothing; only trial precision
  improves.
- Fix: either implement a per-pass yield observation on the harvest path (feed
  `sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current)` into the harvest
  summary as a bounded noisy estimate with an `errorBand`, never the canonical lot yield), or
  correct the catalog description to what is implemented.
- Positive regression: after `harvest_field` with a monitor installed, the harvest observation
  contains a noisy yield estimate plus band, and the canonical yield in state is unchanged.
- Negative regression: without a monitor the observation is absent or has multiplier 1; the
  settlement yield is identical with and without the monitor.

## YM-02 (Medium) — Moisture-focus authority disagreement

- Evidence: `sensorKindsForFocus('moisture')` includes `field_sensor` (`info-sensors.ts:209-211`);
  `scout_field_visit` excludes it (`info-economy.ts:648-652`); irrigation advice does not accept the
  monitor kind (`sensor-irrigation.ts:171-176`). Same root cause as rain-gauge RG-01.
- Fix: one authority - call `sensorKindsForFocus(focus)` from the handler and decide the moisture
  membership once.
- Positive regression: `scout_field_visit(focus:'moisture')` and `get_sensors`-reported focus
  multiplier agree with one installed monitor.
- Negative regression: weather-station-only installs still reduce moisture noise, monitor-only
  installs do not unless the focus map says so.

## YM-03 (Medium) — `quantity > 1` bypasses the duplicate guard

- Evidence: `duplicateActiveSensor` once before the quantity loop (`info-economy.ts:330-343`,
  `369-376`); noise dedupe at `info-sensors.ts:192-200`.
- Fix: re-check duplicates per unit against the growing array, or cap field devices at one per
  call.
- Positive regression: `quantity: 2` on one field is rejected or installs one effective unit.
- Negative regression: `quantity: 2` across two fields still installs two.

## YM-04 (Medium) — Lifetime `MAX_SENSORS` cap over unpruned expired records

- Evidence: `MAX_SENSORS = 40` (`info-economy.ts:111`, `344-350`); no pruning; no sensor disposal
  tool (`sellAutomationAsset` is automation-only).
- Fix: count `activeSensors(...)` for the cap or prune expired records first.
- Positive regression: with 40 expired monitors a new purchase succeeds.
- Negative regression: with 40 active monitors it still returns `LIMIT_REACHED` unchanged.

## YM-05 (Medium) — Bundled catalog disagrees on price and scope

- Evidence: `catalog/data/sensors/sensors.json` yield monitor 220,000¢, `coverage_acres: 0`
  (farm-wide) vs `SENSOR_CATALOG` 42,000¢, 120 acres, field-required (`info-sensors.ts:59-70`);
  both exported (`public/catalog.ts:133`).
- Fix: regenerate the bundled JSON from `SENSOR_CATALOG` or label it as non-settlement reference.
- Positive regression: every engine catalog id exists in the bundled catalog with equal price and
  coverage.
- Negative regression: duplicate/unknown ids still fail `parseSensorCatalog`.

## YM-06 (Low) — Handler aliases rejected at the boundary

- Evidence: `stringArgAny(input,'sensorId','sensor','sensor_id')` (`info-economy.ts:282`) vs no
  sensor entry in `TOOL_ARG_ALIASES` and a schema declaring only `sensorId`.
- Fix: add `sensor_id: 'sensorId'` to `TOOL_ARG_ALIASES` or drop the handler aliases.
- Positive regression: `sensor_id` behaves like `sensorId`.
- Negative regression: an unknown `sensor_id` still returns `UNKNOWN_ID`.

## YM-07 (Low) — `info.sensors` outside invariant coverage

- Evidence: `assertInfoNetworkExtendedState` validates subscriptions/advice reads only
  (`invariants-sensing-marketing-water.ts:579-620`); `assertSensors` covers `state.sensors` only
  (`84-126`).
- Fix: validate `info.sensors` (bounded, unique ids, known sensorId, valid dates) in the network
  invariant.
- Positive regression: a duplicate `info.sensors` id fails fast.
- Negative regression: a valid install passes.

## YM-08 (Low) — Owner hours vanish without a wellbeing record

- Evidence: `addOwnerHours` no-ops when `extendedSystems.wellbeing` is missing
  (`info-common.ts:39-51`); the handler reports hours regardless (`info-economy.ts:402`).
- Fix: create the wellbeing record when absent or return `NO_OPERATOR`.
- Positive regression: hours are recorded in a save without wellbeing.
- Negative regression: the 16-hour cap still blocks.

## YM-09 (Low) — Kind fallback underprices the monitor

- Evidence: `sensorResidualCents` maps kind `field_sensor` to `rain_gauge` (18,000¢) while the
  monitor costs 42,000¢ (`info-sensors.ts:255-262`); only used when the catalog definition lookup
  fails (`scoring.ts:385-407`).
- Fix: derive the residual from the installed record's `costCents` (already stored by
  `createInstalledSensor`) instead of a kind table.
- Positive regression: a monitor with an unknown catalog id is still valued at its stored cost.
- Negative regression: an unknown kind still values 0.

## YM-10 (Low) — Economic result not demonstrated

- Evidence: forced sensor haircut 0.5 (`scoring.ts:1097`) ⇒ −21,000¢ forced NAV at purchase; book
  basis neutral (`scoring.ts:385-407`, `918-940`).
- Fix (evidence, not code): a fixed-seed artifact comparing trial confidence with and without the
  monitor.
- Positive regression: a same-seed run with a monitor reaches a high-confidence variety decision
  sooner or more often.
- Negative regression: a run with no strip trials shows identical profit with and without the
  monitor.

## Cross-entity note

YM-02..YM-08 share root causes with the rain-gauge audit (RG-01, RG-03, RG-04, RG-05, RG-06, RG-08,
RG-09) and live in the shared sensor owner (`info-sensors.ts`, `info-economy.ts`, `info-records.ts`,
`info-common.ts`, `catalog/data/sensors`); fix once there. YM-01 and YM-09 are monitor-specific.
