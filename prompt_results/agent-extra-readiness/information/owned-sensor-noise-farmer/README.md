# The owned-sensor-noise farmer — audit

Prompt: `prompts/extra-prompts/information/03-owned-sensor-noise-farmer.md`
Audited: 2026-12-28 against the current `src/` and `lat.md/` tree, fixed seed `1`.

Lens: buying a sensor tightens live observation noise and the advice that depends on it, and the sensor capital is scored at settlement.

## Verdict

**Works — all findings implemented and verified (2026-12-30).**

Every defect the audit found (F-01–F-07) is now implemented and verified against the current tree: the `--seed 1` dispatcher probes run green and the regression suite `tests/unit/engine/owned-sensor-noise-farmer.test.ts` passes (7 tests; see [findings-and-fixes.md](findings-and-fixes.md#implementation-status)). The original audit verdict and evidence are retained below for history.

Original audit verdict (2026-12-28): **Works with defects.**

The end-to-end owned-sensor loop is live through the public dispatcher on `--seed 1`:

- `buy_sensor` is registered, admitted, debits cash (`10,000,000 → 9,976,000c`) and charges owner hours.
- Ownership is written to both sensor records and survives a full day of ticks.
- A bought soil probe drops `sensorNoiseMultiplier` / `moistureNoiseMultiplier` from `1` to `0.62`.
- The tightened multiplier changes `sensorIrrigationAdvice` (`advisedMm 0 → 3`, `confidencePct 0 → 38`) and changes `schedule_irrigation` (`NO_IRRIGATION_NEEDED` → `WELL_CAPACITY_EXCEEDED`).
- A bought weather station halves `get_weather_forecast` confidence bands.
- The `24,000c` sensor capital is carried in the balanced NAV `sensors` bucket (`holding` NAV unchanged; `forced` basis 50% haircut; `terminalSettlementPayout` reflects it).

Defects found:

1. **F-01 (High)** — Paid weather advice (`get_advice` topic `weather`/`storm`) is rejected by the `weatherSignalRequests` invariant, so the owned weather station's multiplier never reaches that advice path.
2. **F-02 (Medium)** — Observation-published forecast bands (`weatherOutlook`, `weather.forecastOutlook`, spray `forecastBand`) ignore the owned weather station, while `get_weather_forecast` applies the tightening. Two forecast surfaces disagree.
3. **F-03 (Medium)** — The sensor-advised irrigation depth can exceed well capacity; `schedule_irrigation` rejects instead of clamping to the `suggestedMm`, so the sensor-advised pass does not create a work order until the agent re-submits through `irrigate_field`.
4. **F-04 (Low)** — The primary observation/sensor readouts do not-name `buy_sensor` as the enabling tool; only `get_value_of_information` does.
5. **F-05 (Low)** — `get_observation` has no `info` slice until an info write creates `extendedSystems.infoNetwork`, so installed-sensor readouts are absent at the first tick.
6. **F-06 (Low)** — Weather advice publishes its weather-sensor multiplier under the field name `marketSensorMultiplier`.
7. **F-07 (Low)** — Drift notices are emitted, but the sensor listings do not publish drift/accuracy, so an agent cannot see how far a sensor has degraded.

All seven findings above are now implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and [08-evidence-settlement.md](08-evidence-settlement.md) for the seed-1 A/B.

## Evidence classes

- `source-verified` — code path read in the current tree, with the live caller named.
- `runtime-probed` — executed through `createRun` + `createSession` + `invokeTool` with seed `1`; script and captured output are in `probes/`.
- `doc-verified` — `lat.md` anchor checked against the current docs tree.

## Report contents

- [01-orientation.md](01-orientation.md) — observation exposes sensors, costs and noise multipliers.
- [02-purchase.md](02-purchase.md) — `buy_sensor` route, cash debit and owner hours.
- [03-ownership-state.md](03-ownership-state.md) — ownership state and tick persistence.
- [04-noise-tightening.md](04-noise-tightening.md) — live multiplier callers.
- [05-advice-fidelity.md](05-advice-fidelity.md) — irrigation advice and paid-advice fidelity.
- [06-forecast-confidence.md](06-forecast-confidence.md) — forecast band tightening and surface gaps.
- [07-nav-scoring.md](07-nav-scoring.md) — NAV sensor bucket and settlement basis.
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed A/B evidence.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fixes.
- [verification.md](verification.md) — anchor, file and probe verification.

## Probes (seed 1)

- `probes/probe-sensor-ab.seed1.ts` → `probes/probe-sensor-ab.seed1.out` — orientation, purchase, advice, decision, forecast, NAV, one-day persistence.
- `probes/probe-sensor-settlement.seed1.ts` → `probes/probe-sensor-settlement.seed1.out` — holding/forced NAV and terminal settlement with sensors.
- `probes/probe-sensor-irrigation-order.seed1.ts` → `probes/probe-sensor-irrigation-order.seed1.out` — following the sensor advice through the capacity gate.
- `probes/probe-weather-advice.seed1.ts` → `probes/probe-weather-advice.seed1.out` — paid weather advice on the dispatcher.
- `probes/probe-sensor-price-advice.seed1.ts` → `probes/probe-sensor-price-advice.seed1.out` — market terminal price-advice tightening (control).
