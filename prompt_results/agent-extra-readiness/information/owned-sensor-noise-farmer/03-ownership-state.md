# Stage 3 — Ownership state

Does the purchase mark the sensor as owned in state and persist it for later ticks?

## Intent (docs)

`lat.md/information-programs.md#Sensors and subscriptions` says `createInstalledSensor` installs the hardware. `lat.md/state-seams.md#Field and records` says `sensing-state.ts` holds sensors. `lat.md/design-decisions.md#Immutable state` and `#Hash order` require state transitions to be immutable, ordered, and invariant-checked. `lat.md/invariants.md#Invariant hub` runs `assertStateInvariants` on every tick.

## Reality (code + probe)

**The handler writes two state representations.** `src/farmbench/tools/registry/info-economy.ts:323-348`:
- `createInstalledSensor(...)` produces an `InstalledSensor` (id `SEN-<sensor>-<year>-<day>-<n>`, `noiseMultiplier`, `expiresYearIndex/Day`, `fieldId`) which is stored via `withInfo(..., {sensors:[...(info.sensors ?? []), ...installed]})` into `extendedSystems.infoNetwork.sensors`.
- `installed.map(toSensorState)` produces `SensorState` rows appended to `state.sensors` at line 345-348.

`toSensorState` (`src/farmbench/tools/registry/info-records.ts:27-50`) converts `noiseMultiplier` to `accuracy = clampUnit(1 - noiseMultiplier)` (line 46), sets `active:true`, `drift:0`, and maps `market_terminal → imagery` and `rain_gauge → soil_moisture` (lines 28-37). That last mapping is why a market terminal inherits the imagery NAV residual (stage 7).

**Ownership is observable and persists.** Probe after the two purchases: `sensorStateCountAfterProbe = 1 → 2`, `infoSensorsCountAfterProbe = 1 → 2`. Detailed `state.sensors` rows: `SEN-soil_moisture_probe-0-1-1` (`kind:'soil_probe'`, `accuracy:0.38`, `active:true`) and `SEN-farm_weather_station-0-1-2` (`kind:'weather_station'`, `accuracy:0.5`, `active:true`). The 365-day settlement probe still finds both rows at `day 365 / evening`, so they are not dropped by night settlement or snapshotting. A 6-transition advance in the A/B probe ends at `day 2 / evening` with `sensorStateStill:2`, `infoSensorsStill:2`, and the NAV sensor bucket unchanged at 225,000.

**Both representations survive invariant checks** (ticks completed without `assertStateInvariants` failures), so the dual write is structurally valid.

## Verdict

Works: ownership is genuinely recorded in two state seams, the records are bounded/dated, and they persist through a full season. The defect is not persistence but the *translation* between the two representations — `accuracy = 1 - noiseMultiplier` is a different contract that later produces a different effective multiplier (stage 5), and the `market_terminal → imagery` mapping mis-buckets capital (stage 7). See findings F3, F2, F7.
