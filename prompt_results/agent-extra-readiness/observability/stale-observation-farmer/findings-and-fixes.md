# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/extra-prompts/observability/09-stale-observation-farmer.md`.
Evidence classes: `source-verified`, `runtime-probed-seed1`,
`time-injected-seed1-state`, `committed-reference-artifact`. Probe outputs are
under `probes/`.

Severity-ranked findings:

---

## F1 — Medium — `apply_imagery_prescription` rejection envelope drops `enablingTool` and `reason`

**What is wrong.** `src/farmbench/engine/imagery.ts#applyImageryPrescription`
returns a rich rejection payload:

- stale reading (`engine/imagery.ts:277`) →
  `{code: 'PRECONDITION_FAILED', data: {reason: 'imagery reading has expired;
  re-order before prescribing', enablingTool: 'order_imagery'}}`;
- unzoned field (`engine/imagery.ts:295`) →
  `{code: 'NO_MANAGEMENT_ZONES', data: {fieldId, enablingTool: 'soil_test',
  args: {samplingMode: 'precision_grid'}, reason: …}}`.

The tool wrapper at `src/farmbench/tools/registry/imagery.ts:68` throws that
payload away:

```ts
return result.ok
  ? { state: result.state, code: 'OK', data: result.data }
  : { state, code: result.code, data: { orderId } };
```

**Live-caller chain.** `get_observation` / agent turn → `dispatcher.invokeTool`
→ `apply_imagery_prescription` (`tools/registry/imagery.ts:57`) →
`applyImageryPrescription` → wrapper replaces `data`.

**Observed.** `probes/probe-03-stale-alert-timing.seed1.out` day 16:
`{ok: false, code: 'PRECONDITION_FAILED', data: {orderId:
'IMG-F-001-0-1-1'}}` — no `enablingTool`, no `reason`. The unit test
(`tests/unit/engine/imagery.test.ts:136`) checks the *engine* result
`expired.data?.enablingTool`, so the wrapper loss is not covered.

**Fix.** In `src/farmbench/tools/registry/imagery.ts:68`, pass the engine data
through, e.g.
`data: { orderId, ...(result.data ?? {}) }`. Add a dispatcher-level test that
invokes `apply_imagery_prescription` on an expired order and asserts
`enablingTool === 'order_imagery'`.

---

## F2 — Low — same-phase re-order returns an identical reading

**What is wrong.** `orderImagery` draws the three index offsets with
`normal(seed, 'imagery', clock.day, phase, index, 0, noiseScale)`
(`engine/imagery.ts:182–190`). The coordinate contains the day, phase and the
index (0/1/2 for vigour/moisture/nitrogen) but not the product id or the order
id, so ordering the same product twice on the same field in the same phase
yields the same draw (scaled only by the current `noiseScale`).

**Live-caller chain.** `order_imagery` → `orderImagery`.

**Observed.** `probes/probe-05-sensor-noise.seed1.out`: the
`withWeatherStation` and `withSoilProbeAlso` satellite orders (both day 1,
morning, same sensors) return identical values
(`0.015 / 1.000 / 0.540`). A second paid order in a phase buys no new
information.

**Fix.** Include the product and/or a per-field order counter in the `normal`
derivation coordinate (e.g. pass `productId` and
`orders.filter(o => o.fieldId === fieldId).length` into the stream address),
so each paid read is an independent draw while remaining deterministic.

---

## F3 — Low — `NO_MANAGEMENT_ZONES` is unreachable in the shipped single mode

**What is wrong.** `lat.md/crops.md#Precision imagery and decision support`
advertises that `applyImageryPrescription` refuses a field with no management
zones and names `soil_test` in precision-grid mode. In the shipped single
mode every field materialises two opening zones
(`engine/scenario.ts:304/725`), and
`engine/state/invariants-advanced-systems.ts:403` rejects `field.zones` with
length outside 1..6. A live agent therefore cannot reach the branch: the
dispatcher rejects the state first.

**Live-caller chain.** `apply_imagery_prescription` → dispatcher
`assertStateInvariants` → `assertRealismContracts`; only the unit test
(`tests/unit/engine/imagery.test.ts:128`) constructs a zoneless state and
exercises the branch.

**Observed.** `probes/probe-04-action.seed1.out`:
`unzonedBranch: {ok: false, code: 'VALIDATION_ERROR', data: {reason:
'INVARIANT_VIOLATION', message: 'field F-001 zones must list 1..6 zones'}}`.

**Fix.** Either (a) delete the branch and the `NO_MANAGEMENT_ZONES` claim from
the docs/`lat.md`, or (b) if a zoneless field is a real intended state, relax
the invariant for fields without a crop/seam and route the agent through
`soil_test` with the enabling payload (after F1). Do not leave an unreachable
documented gate.

---

## F4 — Low — legacy expiry fallback mis-dates a year-crossing order

**What is wrong.** `imageryExpiry` (`engine/imagery.ts:87`) composes
`validUntilYearIndex ?? orderedYearIndex` with `validUntilDay`. If a legacy
record lacks `validUntilYearIndex` and was written near the year end with a
wrapped day, the expiry lands in the ordered year instead of the next one.

**Live-caller chain.** `get_imagery_status`, `imageryObservation`,
`imageryAlerts`, `applyImageryPrescription`, `ecosystemImageryEvidence` all
route through `imageryExpiry`.

**Observed.** `probes/probe-02-date-arithmetic.seed1.out`:
`legacyWrappedNoYearField_expiry: {yearIndex: 0, day: 10}` for an order
ordered day 360 (so `daysToExpiry` is wrong and the read reports
`legacyWrapped_freshAtDay361: false`). All orders written by `orderImagery`
persist `validUntilYearIndex`, so only old snapshots are affected.

**Fix.** In `imageryExpiry`, when `validUntilYearIndex` is absent and
`validUntilDay < orderedDay`, use `orderedYearIndex + 1`. Alternatively
migrate/normalise missing `validUntilYearIndex` at load.

---

## F5 — Low — imagery actions omit an enabling tool on `INSUFFICIENT_FUNDS` and the sensor-kind split is undocumented

**What is wrong.**

1. `orderImagery` (`engine/imagery.ts:155`) and
   `applyImageryPrescription` (`engine/imagery.ts:304`) return
   `INSUFFICIENT_FUNDS` with no `enablingTool`. The sibling `scout_field`
   returns `enablingTool: 'borrow_operating_line'` together with
   `requiredCents`/`cashCents`
   (`tools/registry/info-economy.ts:750`); the imagery path leaves the agent
   without a recovery hint.
2. Only `weather_station` sensors feed imagery noise
   (`orderImagery` → `weatherSensorMultiplier` → `sensorNoiseMultiplier(['weather_station'])`).
   A `soil_moisture_probe` (0.62) does not change imagery confidence
   (`probe-05`: confidence stays 0.904), even though its catalog description
   advertises reduced sampling error. The docs do not say which hardware
   improves imagery.

**Fix.** Return `{enablingTool: 'borrow_operating_line', requiredCents,
cashCents}` on both `INSUFFICIENT_FUNDS` paths; state in the imagery tool
description/`lat.md/crops.md` that the on-farm weather station is the device
that reduces imagery noise (or deliberately include `soil_probe` in the
imagery multiplier and update the docs).

---

## F6 — Low — no year-scale committed evidence for imagery freshness

**What is wrong.** `docs/reference/scripted-year-baseline.json` publishes
twelve `mechanicScenarios` and none covers imagery or sensors
(`probes/probe-07-evidence-settlement.seed1.out`:
`imageryOrSensorScenarios: []`). Nothing in the reference artifact records an
order, the 2-day warning, the expiry boundary, or a rejected stale
prescription.

**Fix.** Add an imagery-freshness mechanic scenario to the scripted-year
scenario driver (order day 1, assert alert appears day 13, assert prescription
OK day 15, assert `PRECONDITION_FAILED` day 16) and commit its hashes so
year-scale drift covers the mechanic.

---

## F7 — Low — `get_imagery_status` recomputes `imageryAlerts` three times

**What is wrong.** `tools/registry/imagery.ts:97–103` calls
`imageryAlerts(state)` three separate times per status read (for `stale`,
`expiringSoon` and `alerts`). Correctness is unaffected, but the helper runs
`imageryDaysToExpiry` over every order three times per call.

**Fix.** Compute `const alerts = imageryAlerts(state);` once and derive the two
counts from it.

---

## Verified negative (not a finding)

- **Alerts are not "after expiry only".** `imageryAlerts`
  (`engine/imagery.ts:368`) fires when `daysToExpiry <=
  IMAGERY_EXPIRY_WARNING_DAYS` (2), i.e. two days before expiry, on the expiry
  day (still fresh), and afterwards. Live loop
  `probe-06-live-day-loop.seed1.out` shows days 13/14/15 `low` alerts and
  day 16 `medium` stale alert.
- **Alerts and the observation slice do name the enabling tool.**
  `imageryAlerts` sets `enablingTool: 'order_imagery'`;
  `imageryObservation` sets `apply_imagery_prescription` while fresh and
  `order_imagery` when stale; `get_imagery_status` publishes a top-level
  `enablingTool`. Only the prescription rejection envelope loses it (F1).
- **No zero-caller helper.** `infoNotExpired` (19 occurrences), `offsetInfoDays`
  (info-advice.ts:651), `imageryAlerts` (observation fan-in + status),
  `imageryFresh` / `imageryDaysToExpiry` / `imageryExpiry` (status,
  observation, prescription, ecosystem evidence), `sensorNoiseMultiplier`
  (imagery, scouting, trials, observation, forecast) all have live callers.
- **Sensor noise reaches confidence.** `farm_weather_station` moves satellite
  confidence 0.808 → 0.904 (`probe-05`) and the sensor expires inclusively on
  its expiry day.
- **Freshness is not cosmetic.** It gates the paid per-zone VRI mutation
  (`probe-04`: 10 mm applied → 7 mm effective at factor 0.7) and the
  remote-sensing ecosystem uncertainty floor.

