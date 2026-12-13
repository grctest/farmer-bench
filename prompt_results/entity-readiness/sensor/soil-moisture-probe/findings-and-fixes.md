# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 0 - Medium 3 - Low 2.

---

## SMP-01 (Medium) - Expired probes keep improving irrigation advice forever

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/sensor-irrigation.ts:162-196` (band reads only
  `active`/outage), `src/farmbench/engine/state/sensing-state.ts:17-43`
  (no expiry field), `src/farmbench/tools/registry/info-records.ts:28-51`
  (`active: true` at purchase, never cleared).
- Why it matters: the catalog lifetime is 1,460 days and the info seam honours
  it (`info-sensors.ts:160-170`), but the `SensorState` mirror used by
  irrigation carries no expiry and nothing ever sets `active: false`, so an
  expired probe keeps its full 0.62 noise reduction indefinitely. NAV drops the
  asset at expiry (`scoring.ts:385-405`) while the advice keeps the benefit -
  the farmer gets the sensor's value without the asset on the books.
- Exact fix: stamp `expiresYearIndex`/`expiresDay` on `SensorState` (or
  deactivate expired entries in a Night pass) and filter by expiry in
  `moistureNoiseMultiplier`, matching `activeSensors`.
- Positive regression: a probe past its lifetime no longer changes the advice
  multiplier and is reported as expired by `get_sensors`.
- Negative regression: a probe inside its lifetime still yields 0.62.

---

## SMP-02 (Medium) - Sensor drift accrues at Night but never reaches advice, and the advertised recalibration does not exist

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/sensor-irrigation.ts:96-150` (Night drift +
  notice), `:162-196` (published band always wins over `accuracy`), `:83-86`
  (`recalibrate_sensor` hint), `:286-340` and `:371-395` (engine recovery with no
  caller), `src/farmbench/engine/machinery-system.ts:690` (Night caller).
- Why it matters: drift is generated and persisted every Night, but
  `moistureNoiseMultiplier` reads `publishedSensorNoiseMultiplier` first and only
  falls back to `sensor.accuracy` for non-catalog ids, so drift can never widen
  the band; and there is no registered `recalibrate_sensor` tool, so the notice's
  recovery path is a dead name. `recalibrateSensor`/`sensorRecalibrationAction`
  are implemented but unreachable - a helper without a live caller.
- Exact fix: fold drift into the effective noise
  (`published * (1 + drift * k)` clamped), and register a `recalibrate_sensor`
  tool in the info-economy registry that calls `sensorRecalibrationAction`.
- Positive regression: after drift accrues, the advice band widens; after the
  priced recalibration it narrows again and cash falls by 3,500c once.
- Negative regression: a fresh probe has drift 0 and the published 0.62 band.

---

## SMP-03 (Medium) - `buy_sensor` duplicate guard is per call, but `quantity` up to 10 stacks identical probes

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/info-economy.ts:296-303`
  (quantity 1..10), `:331-342` (one duplicate check), `:369-376` (quantity
  records installed);
  `src/farmbench/engine/sensor-irrigation.ts:167-192` multiplies every probe;
  `src/farmbench/engine/info-sensors.ts:185-205` dedupes by sensor id/field.
- Why it matters: a second one-at-a-time purchase is refused as
  `DUPLICATE_SENSOR`, but one call with `quantity: 10` installs ten probes on the
  same field. The irrigation band multiplies all ten (0.62^10 -> floor 0.15,
  confidence 85%) while the scouting band counts one - so the duplicate rule is
  both bypassable and inconsistent between two consumers of the same hardware.
  It also spends 240,000c and occupies ten of the forty sensor slots.
- Exact fix: run the duplicate check per unit at install (or cap `quantity` to 1
  for field devices with an existing active unit), and make both noise
  consumers dedupe identically.
- Positive regression: after one probe is active, `quantity: 10` is refused or
  reduced to a non-duplicating count.
- Negative regression: ten probes on ten distinct fields still each count once.

---

## SMP-04 (Low) - Expired sensors permanently consume the `MAX_SENSORS` budget

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/info-economy.ts:111`, `:344-349`;
  no removal path (`info-economy.ts:385`, `:390-393`).
- Why it matters: the cap counts `info.sensors.length` including lifetime-expired
  entries, and nothing ever removes them, so over a long run the farm can be
  blocked from buying sensors by hardware that no longer works.
- Exact fix: count only active sensors toward the cap (or prune expired records
  in a Night pass / add a disposal tool).
- Positive regression: after a probe expires, a new purchase is allowed.
- Negative regression: forty active sensors still hit `LIMIT_REACHED`.

---

## SMP-05 (Low) - Irrigation cash update bypasses the posted ledger balance

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/water-rights.ts:2017-2034`.
- Why it matters: after posting utilities debit / cash credit, the handler sets
  `cashCents: withNotice.finance.cashCents - costCents` instead of
  `accountBalanceCents(ledger, 'cash')`; any pre-existing drift between cash and
  the ledger is silently carried and the irrigation cost can be misstated.
- Exact fix: read the cash balance from the posted ledger.
- Positive regression: after irrigation, `finance.cashCents` equals the ledger
  cash balance.
- Negative regression: a zero-cost pass posts nothing and leaves cash unchanged.

---

## Summary

| id | severity | disposition |
|---|---|---|
| SMP-01 | Medium | confirmed: no expiry in the irrigation band |
| SMP-02 | Medium | confirmed: drift never read; recalibration tool absent |
| SMP-03 | Medium | narrowed: duplicate guard exists but `quantity` bypasses it |
| SMP-04 | Low | confirmed: expired sensors consume the cap |
| SMP-05 | Low | confirmed: cash bypasses the ledger |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
