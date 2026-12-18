# Findings and fixes: yield monitor

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current statements are **source-verified**; no runtime probe, no tests, no provider call. Prior-folder text is **historical**.

## Severity ranking

| Severity | Definition | IDs |
|---|---|---|
| Critical | core-loop blocker, state corruption, harness crash, money mint | none |
| High | advertised capability dead, materially misleading, economically exploitable, major compliance gap | YM-01 |
| Medium | partial mechanic, hidden state, material agent friction | YM-02, YM-05 |
| Low | localized schema/document/helper drift | none |

## Resolved since prior audit (do not re-report as open)

These were open or stale in the prior report/folder; current source resolves them. Re-derived from source, not from committed artifacts.

1. **Prior F-01 — "advertised strip-trial precision not wired" → RESOLVED (partial).** `run_strip_trial` computes `noiseMultiplier = max(0.15, sensorNoiseMultiplier(info.sensors, ['field_sensor'], field.id, current) * subscriptionNoiseMultiplier(...))` at `src/farmbench/tools/registry/info-economy.ts:979-991` and passes it into `createStripTrialRecord` (:994-1004). Because the installed yield monitor has `kind: 'field_sensor'` (`info-sensors.ts:62`), its 0.6 multiplier reaches `strip-trials.ts#trialYearResult` plot error (`strip-trials.ts:465`). The prior report's exact claim is stale. YM-01 below is narrower: it concerns only the "per-pass yield observations" clause, which remains unimplemented.
2. **YM-03 — `quantity > 1` bypasses duplicate guard → RESOLVED.** `info-economy.ts:339-358` explicitly refuses `quantity > 1` with `DUPLICATE_SENSOR` before any mutation.
3. **YM-04 — lifetime `MAX_SENSORS` cap over unpruned expired records → RESOLVED.** `info-economy.ts:359-366` caps on `activeInstalled.length + quantity`; `activeSensors` filters expired units (`info-sensors.ts:174-187`).
4. **RESOLVED-S1/S2/S3 hold (re-verified).** `strip-trials.ts#trialYearResult` :441-528 publishes only `meanYieldA/B`, `difference`, `standardError`, 80% CI; the hidden `trueYieldA/B` (:463-464) and per-plot draws never appear in a tool result or prompt. `scouting.ts#scoutingObservation` publishes noisy values + bands only.
5. **Shared noise authority (re-verified).** `publishedSensorNoiseMultiplier` (`info-sensors.ts:101-105`) is consumed by `sensor-irrigation.ts:215` and `:352`, replacing caller-visible accuracy claims for the kinds it accepts.
6. **Residual NAV-neutral (re-verified).** `scoring.ts#sensorCapitalCents` :361-381 prices the yield_monitor at `definition.costCents = 42,000` by `sensorId` and zeroes it at catalogue expiry; `get_sensors.residualBySensorId` (`info-economy.ts:449-460`) reports the same 42,000c.

## YM-01 (High) — advertised per-pass yield observations do not exist

- **Where:** catalog description `src/farmbench/engine/info-sensors.ts:68-69` ("Per-pass yield and stand observations; makes strip-trial results more precise."). Source-wide search of `src/farmbench` finds no per-pass yield tool, field, or output: only the description itself (grep for `per.pass|pass yield|yield observation|per_pass` returns `info-sensors.ts:69` plus unrelated perennial-block/appliance hits). `providers/prompt.ts#buildDayPrompt` has no sensor section. Stand observations exist via `scout_field_visit(focus=stand)` and strip-trial mean-yield bands via `get_trial_results`, but neither is a per-pass yield reading.
- **Why it matters:** the agent pays 42,000c and 2 owner-hours for a headline data product the tool surface never delivers; this is a materially misleading advertised capability (High), even though the secondary strip-trial clause is genuinely wired.
- **Exact fix (choose one; do both for belt-and-braces):**
  1. Implement the advertised product: add a `get_yield_monitor_read` entry to `infoEconomyToolEntries` in `src/farmbench/tools/registry/info-economy.ts` that resolves an active `yield_monitor` via `duplicateActiveSensor`/`activeSensors`, reads the seeded per-pass yield from the same yield authority used at harvest (`src/farmbench/engine/yield.ts#harvestedYield`), perturbs it by `publishedSensorNoiseMultiplier('yield_monitor')`, and publishes only a bounded value + `errorBand` with `basis: 'advisory-projection'` and `settlementInput: false`. Never publish the un-noised draw or let the read enter settlement.
  2. Or make the catalog honest: change `SENSOR_CATALOG[yield_monitor].description` at `src/farmbench/engine/info-sensors.ts:68-69` to e.g. `"Improves stand scouting and strip-trial precision; no per-pass yield feed."` and update `lat.md/information-programs.md#Sensors and subscriptions` wording accordingly.
- **Positive regression:** with an active yield monitor installed on field F, a per-pass read for F returns a noisy yield band whose width is driven by 0.6 (option 1); or (option 2) the exported `SENSOR_CATALOG` description contains no `per-pass` token and a schema/doc test asserts advertised capabilities match implemented tools.
- **Negative regression:** with no monitor on F, the per-pass read refuses with `NO_SENSOR` and enabling tool `buy_sensor`; canonical harvest yield and NAV are identical with and without the monitor in both cases.

## YM-02 (Medium) — moisture-focus sensor authority disagreement

- **Where:** three conflicting maps: `src/farmbench/engine/info-sensors.ts#sensorKindsForFocus` :227-229 includes `field_sensor` for `moisture`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` :683-684 uses only `['weather_station','soil_probe']` for `moisture`; `src/farmbench/engine/sensor-irrigation.ts#moistureNoiseMultiplier` :198-203 accepts only `soil_probe`/`soil_moisture`/`weather_station`. The `sensorKindsForFocus('moisture')` branch is dead: its only consumer `scoutingSensorMultiplier` is called once, at `src/farmbench/tools/registry/field-work.ts:848`, with focus hardcoded `'pest'`.
- **Why it matters:** an agent relying on the helper/docs expects a moisture benefit from the monitor; the live moisture handlers give none. Hidden-state/friction defect, not a mint.
- **Exact fix:** designate one moisture authority. Preferred: export a `moistureSensorKinds()` constant from `src/farmbench/engine/info-sensors.ts` and use it in all three places — have `sensorKindsForFocus('moisture')` return it, have `info-economy.ts:683-684` import it instead of its inline array, and either add `field_sensor` to `sensor-irrigation.ts#moistureNoiseMultiplier`'s allow-list (:198-203) or document why field-scope yield monitors are excluded from irrigation advice. If the intended rule is exclusion, delete the `field_sensor` entry from `info-sensors.ts:228` and remove any doc claim of monitor-driven moisture reads.
- **Positive regression:** with only a yield monitor installed, `get_sensors` reported moisture multiplier and the multiplier used by `scout_field_visit(focus=moisture)` agree numerically (both 0.6 or both 1.0 after the chosen rule).
- **Negative regression:** with no installed sensor, all three paths return multiplier 1; with only a rain gauge (also `field_sensor`), behavior matches the chosen rule and no path reports a benefit it does not apply.

## YM-05 (Medium) — bundled sensor catalog disagrees on price and scope

- **Where:** `src/farmbench/catalog/data/sensors/sensors.json:31-53` vs `src/farmbench/engine/info-sensors.ts:60-70`. Same id `yield_monitor`: bundled kind `yield_monitor`, cost 220,000c, coverage 0, accuracy 90/noise 6, ten `supported_crop_ids`; engine kind `field_sensor`, cost 42,000c, coverage 120, noiseMultiplier 0.6, lifetime 3,650 days. `loadSensorCatalog` (`catalog/sensors.ts:9-13`) loads the bundle at `catalog/loader.ts:273` and exports it at `public/catalog.ts:133`, but no live tool reads `context.catalog.sensors`; both sensor tools declare `catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG'`.
- **Why it matters:** two published catalogs advertise a 5× price difference and different field scope for the same instrument. No live money effect today (the engine catalog is the authority), but this is materially misleading provenance and a future-integration hazard.
- **Exact fix:** make the engine catalog the single authority for `yield_monitor`: update `catalog/data/sensors/sensors.json:31-53` to `kind: 'field_sensor'`, `cost_cents: 42000`, `coverage_acres: 120`, `noise_pct: 40` (or add a documented conversion from `noiseMultiplier 0.6` to the bundled `noise_pct` scale), and add `install_days: 2` to match `installOwnerHours: 2`; or, if the bundle is a separate legacy dataset, add an explicit `authority: 'engine'` marker and stop exporting the conflicting row from `public/catalog.ts`. Add a catalog-consistency check that asserts every shared id has equal price and scope across both catalogs.
- **Positive regression:** a catalog-consistency check comparing all shared ids between `SENSOR_CATALOG` and the bundled `sensors.json` passes, and `buy_sensor('yield_monitor')` debits the same 42,000c that every published catalog advertises.
- **Negative regression:** deliberately change the bundled price to 220,000c; the consistency check fails and no tool ever charges the changed value (price still 42,000c from the engine catalog).
