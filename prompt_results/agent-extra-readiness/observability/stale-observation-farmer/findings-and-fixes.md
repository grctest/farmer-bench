# Findings and fixes — stale-observation farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/pure-function probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); stage analysis is in documents 01–08.

---

## F1 — Critical: the stale alert fires only after expiry and names no enabling tool, so it cannot change a decision

**File/symbol:** `src/farmbench/engine/imagery.ts#imageryAlerts:296-314` — filter at lines 304-307 is `now = yearIndex*365 + day`, `valid = orderedYearIndex*365 + validUntilDay`, keep when `now > valid`; message at line 311 is `"Imagery reading for ${order.fieldId} is stale"`. The returned shape has only `id`, `kind`, `message`, `severity` — no `enablingTool`/`requires`. `src/farmbench/engine/imagery.ts#applyImageryPrescription:225-230` rejects the same reading with `PRECONDITION_FAILED`, whose result carries no enabling tool (`src/farmbench/tools/registry/imagery.ts:60-63` returns only `{orderId}`).

**Live-caller chain:** `imageryAlerts` ← `src/farmbench/engine/observe.ts#buildObservation:949` (agent's per-round observation) and `src/farmbench/tools/registry/imagery.ts#get_imagery_status:87`. `applyImageryPrescription` ← `registry/imagery.ts#apply_imagery_prescription:60`. Both are reachable through `createSession` → `invokeTool`.

**`--seed 1` probe:** order valid through day 15 (`validUntilDay: 15`); alerts `0` on days 1–15, `1` on days 16–18 (`firstStaleDay: 16`). Observation alert sample `{id:'imagery:IMG-F-001-0-1-1', kind:'event', message:'Imagery reading for F-001 is stale', severity:'low'}`; `hasEnablingTool: false`, `hasRequires: false`. Prescription code `NO_MANAGEMENT_ZONES` on days 1–15, `PRECONDITION_FAILED` from day 16. 365-day walk: `daysWithoutStaleAlert: 15`, `daysWithStaleAlert: 349`, `finalWorkOrderCount: 0`.

**Impact:** the agent learns a reading is stale only after its usable window closed, with no hint to re-order (`order_imagery`). The doc promise that imagery alerts "surface stale readings" (`lat.md/crops.md:73`) is technically true but operationally useless — the signal cannot change an action.

**Fix:** (1) add a pre-expiry band in `imageryAlerts` (fire when `now >= valid - N`, message `"… expires day {valid}; refresh via order_imagery"`); (2) add `enablingTool:'order_imagery'` + `args:{fieldId,productId}` to the alert object and to `buildObservation`'s alert entry; (3) make the `PRECONDITION_FAILED` result carry the same enabling payload and propagate it in `registry/imagery.ts:60-63`; (4) raise post-expiry severity to `medium`; (5) add a `--seed 1` regression asserting a pre-expiry alert on day 13 and no `PRECONDITION_FAILED` before day 16.

---

## F2 — Critical: the engine-named enabling tool (`soil_test precision_grid`) writes invariant-invalid zones and aborts the next tick

**File/symbol:** `src/farmbench/tools/registry/field-work.ts#precisionGridPrescription:1326-1374` builds management zones without clamping `yieldPotentialPct`; the soil-test handler writes them at lines 795-839 (`managementZones: zonePlan.zones`). `src/farmbench/engine/state/invariants-advanced-systems.ts#assertManagementZone:796-824` requires `optionalPercent(zone.yieldPotentialPct)` (0–100) at line 811 and throws at 821-823. `applyImageryPrescription`'s `NO_MANAGEMENT_ZONES` branch is the only tool that names `soil_test` as the way to get zones (`imagery.ts:239-250`).

**Live-caller chain:** `invokeTool('soil_test', {samplingMode:'precision_grid'})` → `field-work.ts` handler → `precisionGridPrescription` → `persistVariableRateToField` → `field.managementZones` → `assertStateInvariants` (`invariants.ts:145`) → `runTick` → `endPhase` on the next phase advance.

**`--seed 1` probe:** raw zones after `soil_test` were `[94, 97, 102]` (`zoneWorkaround.rawYieldPotentialPct`; isolated run showed Z-03 `yieldPotentialPct: 102`), and the next `end_phase` threw `TypeError: field F-001 management zone Z-03 is invalid` at `invariants-advanced-systems.ts:821`. The main probe aborted at `stage5` (exit 2) until the value was clamped in probe-only state. Note: `src/farmbench/tools/registry/field-work.ts` mtime was 2026-11-22 13:37 UTC (concurrent edit during this session); no `src/` file was edited by this audit — re-verify after edits settle.

**Impact:** the only tool the engine advertises for creating the zones a fresh imagery prescription requires crashes the season. The enabling loop of stage 5 → stage 7 is unreachable in a clean run.

**Fix:** (1) clamp `yieldPotentialPct` to `[0,100]` (and validate other bounded zone fields) in `precisionGridPrescription` or in `persistVariableRateToField`; (2) add a `--seed 1` regression that `soil_test {samplingMode:'precision_grid'}` followed by `end_phase` does not throw and yields 3 valid zones; (3) re-run the stage-5/7 probe without any workaround.

---

## F3 — High: `infoNotExpired` does not gate imagery freshness; imagery uses divergent inline date math

**File/symbol:** `src/farmbench/engine/info-state.ts#infoNotExpired:184-192` is called only by `src/farmbench/engine/info-sensors.ts#activeSensors:150` and `src/farmbench/engine/info-subscriptions.ts#activeSubscriptions:128`. `src/farmbench/engine/imagery.ts#imageryAlerts:302-307` and `#applyImageryPrescription:225-230` compute freshness inline (`now > valid`, `clock.day > validUntilDay`) and never call `infoNotExpired` or build an `InfoDate`.

**Live-caller chain:** `infoNotExpired` ← `activeSensors` ← `sensorNoiseMultiplier`/`get_sensors` (sensor expiry) and ← `activeSubscriptions` ← advice/subscription paths. No chain reaches imagery, advice records, or letters. `offsetInfoDays` (`info-state.ts:195`) has no imagery caller either; its consumers are `registry/info-advice.ts:245` and the info-network layer.

**`--seed 1` probe / caller search:** grep of `src/**/*.ts` found exactly two `infoNotExpired` call sites (the two above) and no imagery/advice/letters use. Primitive boundary verified correct in isolation (`infoNotExpired` true at expiry day 15, false at 16).

**Impact:** `lat.md/information-programs.md#Information dating:39-43` presents `infoNotExpired` as the freshness decision for information artifacts, but the mechanic under audit bypasses it. Duplicated boundary logic already produced the year-boundary defect F5.

**Fix:** give `ImageryOrder` a dated expiry (`expiresYearIndex`/`expiresDay` via `addInfoDays`) and replace both inline checks with `!infoNotExpired(expiry, now)`; add a unit test that an order is prescribable iff `infoNotExpired` is true.

---

## F4 — High: `sensorNoiseMultiplier` never reaches imagery confidence; confidence cannot signal freshness

**File/symbol:** `src/farmbench/engine/imagery.ts#orderImagery:133` sets `noiseScale = profile.baseNoise * (1 + profile.cloudRisk)` and `:150-151` sets `confidence = 1 - noiseScale*2`, with no sensor lookup. `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier:161-174` is live only through `scoutingSensorMultiplier:195` (`tools/registry/field-work.ts:556`), `weatherSensorMultiplier:208` (`registry/observe.ts:448`, `registry/info-advice.ts:151`), `marketSensorMultiplier:216`, and direct calls at `registry/info-economy.ts:572,808`.

**Live-caller chain (sensor side):** `invokeTool('buy_sensor')` → `registry/info-economy.ts:246-360` installs `InstalledSensor` on `extendedSystems.infoNetwork.sensors` → `activeSensors` (`info-sensors.ts:145`) → `sensorNoiseMultiplier` → scouting/forecast/advice published precision. That chain does **not** reach `orderImagery`.

**`--seed 1` probe:** `buy_sensor {sensorId:'soil_moisture_probe'}` → `OK`, sensors `0 → 1`, `activeSensorsNow: 1`, `sensorNoiseWithProbe: 0.62` vs `sensorNoiseWithoutProbe: 1`. A freshly ordered `satellite_ndvi` after purchase still had `confidence: 0.808` — identical to the pre-sensor reading (`noiseScale = 0.08*1.2 = 0.096`). Confidence is static over the reading's life.

**Impact:** `lat.md/information-programs.md#Sensors and subscriptions:13-17` ("sensors reduce noise on scouting, weather and market signals") holds for scouting/advice but not for the imagery reading under audit. The `confidence` field cannot help the agent judge freshness or fidelity, so the "fresh vs stale" distinction rests entirely on the late alert (F1).

**Fix:** fold `sensorNoiseMultiplier(sensors, ['field_sensor','soil_probe'], fieldId, infoDate(clock.yearIndex, clock.day))` into `noiseScale` and recompute `confidence`; add an `errorBand` and expiry to `ImageryAdvice`; add a `--seed 1` regression asserting `confidence(with probe) > confidence(without)`.

---

## F5 — Medium: `validUntilDay` is a clamped day-of-year, not a dated expiry

**File/symbol:** `src/farmbench/engine/imagery.ts#orderImagery:158` — `validUntilDay: Math.min(365, clock.day + profile.revisitDays)`; `#applyImageryPrescription:225-230` adds `order.orderedYearIndex !== clock.yearIndex`.

**Live-caller chain:** `orderImagery` ← `registry/imagery.ts#order_imagery:36`; `validUntilDay` is read by `imageryAlerts:305`, `applyImageryPrescription:227`, and echoed in `get_imagery_status:81-88`.

**`--seed 1` probe:** a day-360 order with a 14-day revisit gets `validUntilDay: 365` (`wouldExpireOnAbsoluteDay: 374`); synthetic clock at day 365 produced `alertsAtDay365: 0`. The two date checks disagree: the alert considers a year-1 reading "not stale" while the prescription rejects it for being a different year.

**Fix:** store a full `InfoDate` expiry via `addInfoDays` and drive both checks through `infoNotExpired` (F3); drop the `Math.min(365,…)` clamp and expose the absolute expiry in the status tool.

---

## F6 — Low: `get_imagery_status` exposes only a stale count, not per-order freshness metadata

**File/symbol:** `src/farmbench/tools/registry/imagery.ts#get_imagery_status:68-91` — `data: {orders:[{...order, advice: imageryAdvice(order)}], stale: imageryAlerts(state).length}`.

**Live-caller chain:** `get_imagery_status` ← `createSession`/`invokeTool`; `imageryAlerts` live at `observe.ts:949` and here at `:87`.

**`--seed 1` probe:** `statusStale` transitions `0 → 1` on day 16 but provides neither the offending order ids, expiry day, age, nor a refresh tool; the observation alert is a plain low-severity event (F1). An agent cannot enumerate "which reading is stale and when did it expire" from the read-only status tool.

**Fix:** return `orders[i].stale`, `orders[i].expiresDay`, `orders[i].ageDays`, and `orders[i].enablingTool`, plus a `staleOrderIds` array, while keeping the count for backward compatibility.

---

## F7 — Low: applying a fresh reading leaves no work-order or audit evidence tying the decision to the order

**File/symbol:** `src/farmbench/engine/imagery.ts#applyImageryPrescription:255-280` mutates `field.variableIrrigation` through `setVariableIrrigation` and posts a ledger entry, but creates no work order, notice, or operations-log record. `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation:137` is the live mutation; `#variableIrrigationFactor:78` reaches settlement at `src/farmbench/engine/water-rights.ts:871`.

**Live-caller chain:** `apply_imagery_prescription` → `applyImageryPrescription` → `setVariableIrrigation` → `field.variableIrrigation` → `variableIrrigationFactor` → irrigation settlement. No `operations-log`/work-order branch on this path.

**`--seed 1` probe:** fresh prescription `OK` with three zone factors `0.717`; 365-day walk ended `finalWorkOrderCount: 0`, `finalAlertCount: 1`. The VRI effect is real (not cosmetic) but the staleness-driven *decision* is invisible in the work-order/evidence surface.

**Fix:** emit a dated `fileOperationsLog` entry (or work-order-style record) keyed by `orderId` when a prescription is applied, and surface it in `buildObservation` so the season leaves auditable evidence of a freshness-driven action.

---

## F8 — Low: imagery tool schemas are generated fallbacks with no required fields

**File/symbol:** `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:253` / `#fallbackArgKeysFor:240`, consumed by `src/farmbench/tools/registry.ts:11`, produces the schemas for `order_imagery` / `apply_imagery_prescription` / `get_imagery_status`; `registry/imagery.ts:31-33` rejects a missing `productId` with `UNKNOWN_PRODUCT`.

**Live-caller chain:** `exportToolSchemas()` → generated schema with `additionalProperties:false`, large shared property bag, no `required` list; handler validation is the only guard.

**`--seed 1` probe:** `imageryInSchemas` lists all three tools; fallback keys include `fieldId`, `productId`, `orderId` (so arguments are expressible), but no field is required by the schema.

**Fix:** add closed hand-written schemas (with `required` arrays) for the three imagery tools so missing arguments fail at the validation boundary with an actionable message rather than as an engine rejection.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Stale alert fires only after `validUntilDay` (first alert day 16 for a day-15 expiry), names no enabling tool, and coincides with `PRECONDITION_FAILED` |
| F2 | Critical | Engine-named `soil_test precision_grid` emits `yieldPotentialPct > 100`, failing the next tick's zone invariant and aborting the season |
| F3 | High | `infoNotExpired` has no imagery/advice/letters caller; imagery uses divergent inline date math |
| F4 | High | Sensor noise changes scouting 1→0.62 but imagery confidence stays 0.808; confidence cannot signal freshness |
| F5 | Medium | `validUntilDay` is a 365-clamped day-of-year; a day-360/14-day order is treated valid to day 365 instead of absolute 374 |
| F6 | Low | `get_imagery_status` reports only `stale` count, no per-order expiry/age/refresh tool |
| F7 | Low | Fresh prescriptions write VRI but leave no work-order/log evidence tying the decision to the order |
| F8 | Low | Imagery tool schemas are generated fallbacks with no `required` fields |
