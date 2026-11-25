# Stage 4 — Brooders

**Verdict: Partially ready.** `assessBrooder` is live and its outcomes settle real health/head loss, but the “brooder” is a declared thermostat number with no ambient coupling and no published target.

## What works

- `src/farmbench/engine/livestock-ration.ts#assessBrooder` (`:530-558`) compares `brooderTempC` to an age-easing target (`max(24, 33 - floor(age/7)*3)`) and returns COLD/HOT penalties and mortality rates.
- Live call: `herdDiscipline` (`:285-297`) runs it for broiler/layer herds with `brooderTempC` set, applying health penalty, mortality rate and `headLost` to settlement.
- `manage_livestock action=microclimate` writes `brooderTempC` (and `creepZoneWarmed`, `predatorProofed`) through a real mutation with validation (`registry-livestock-husbandry.ts#microclimateLivestock:1120-1213`); `brooderTempC` is present in the generated schema.

## What is broken / missing for an agent

- The temperature is a static asserted number: no heater/fuel cost, no drift toward `weatherForRunDay().tMinC`, and no explicit `heat_brooder` action. Paying $30 to assert 32 °C is the whole mechanic (prior audit F-05 residual).
- The age target is hidden inside the helper: `get_herd_status`/observation expose `brooderTempC`? — `HerdObservation` does **not** include `brooderTempC`, so an agent cannot verify the setting or see the target; the one-time setting eventually flips to `BROODER_HOT` as chicks age with no warning.
- Species gate is limited to `broiler`/`layer`, so newly hatched chicks of other species get no brooder effect.

## How to fix

- Model temperature as drifting toward ambient and raised by a priced `heat_brooder` action; publish `brooderTempC`, target and assessment code in `HerdObservation`/`get_herd_status`; add a no-arg microclimate status read.

## Citations

`lat.md/livestock-systems#Species-specific husbandry`; `src/farmbench/engine/livestock-ration.ts:530-558`; `src/farmbench/engine/livestock-husbandry.ts:285-297`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1120-1213`; `src/farmbench/engine/observe.ts:194-262`.
