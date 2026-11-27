# Stage 5 — Advice fidelity

Does `sensorIrrigationAdvice` change its recommendation when the multiplier tightens — and does the tightened `sensorNoiseMultiplier` reach it?

## Intent (docs)

`lat.md/land-water.md#Farm utilities`: "`sensorIrrigationAdvice` proposes a pass from a bounded, seeded reading of field moisture whose error shrinks when an active soil probe is installed; the exact hidden moisture is never published." `lat.md/information-programs.md#Sensors and subscriptions` frames `sensorNoiseMultiplier` as the fidelity mechanism. The prompt's suspected seam is that a scored sensor's tightened multiplier never reaches this advice.

## Reality (code + probe)

**A real work-order decision changes under `--seed 1`.** `schedule_irrigation` (`src/farmbench/tools/registry/crop-animal-expansion.ts:230-275`) calls `sensorIrrigationAdvice(field, state.sensors, clock, seed)` and, when `advisedMm > 0`, calls `createIrrigateWorkOrder`. A/B on field `F-001` (`waterMm 140`, `fieldCapacityMm 200`, target 150 mm):

| Arm | `schedule_irrigation` result | `advisedMm` | `observedMoistureMm` | effective `noiseMultiplier` | `confidencePct` |
|---|---|---|---|---|---|
| No purchase | `NO_IRRIGATION_NEEDED` | 0 | 151.3 | 1.00 | 0 |
| After soil probe | `OK` (irrigate work order created) | 1 | 149.3 | 0.82 | 18 |

A direct helper contrast with the same seed/day/field (no sensors vs a synthetic active probe) reproduces the same shift, so the change is caused by noise, not by a different RNG index: `uniform(seed,'sensors',day,rngPhaseCoordinate(...,'moisture',field.id),0)` is index-0 in both cases.

**The suspected dead seam is real in mechanism but not in effect.** `sensorIrrigationAdvice` (`src/farmbench/engine/sensor-irrigation.ts:64-94`) calls `moistureNoiseMultiplier` (`:31-61`), **not** `sensorNoiseMultiplier` from `info-sensors.ts`. The conversion happens in `toSensorState` (`src/farmbench/tools/registry/info-records.ts:46`): `accuracy = 1 - noiseMultiplier` (0.62 → 0.38), and `moistureNoiseMultiplier` computes `Math.max(0.2, Math.min(1, 1.2 - accuracy + drift))` (`:56-58`) = 0.82 with `drift:0`. So:

- published/told to agent: `0.62` (`buy_sensor` result, `get_sensors` catalog, `lat.md/information-programs.md` contract);
- actually applied to advice: `0.82`;
- no live caller links `sensorNoiseMultiplier` to `sensorIrrigationAdvice` (grep: `sensorIrrigationAdvice` callers = only `crop-animal-expansion.ts:248`).

The advice improvement is real but ~3× weaker than advertised in error reduction (0.82 vs 0.62), and the agent cannot derive 0.82 from anything the tool surface reports.

**Fidelity is weak in absolute terms too:** the whole effect is a 2.0 mm moisture-reading change that flips a single irrigation pass from 0 to 1 mm on this seed/day. It is a decision change, but a marginal one; there is no calibration that ties the probe's price to the value of the advice it buys.

## Verdict

Works: the owned sensor produces a genuine, observable, fixed-seed change in `sensorIrrigationAdvice` and a real work order. Broken: the published noise multiplier does not reach the advice path; a parallel, differently-calibrated multiplier does, and the status surface reports the wrong number. "The exact hidden moisture is never published" holds. See findings F3, F2.
