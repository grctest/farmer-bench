# Stage 2 — Catalog and probability

**Functional.** The dome is a real catalogued extreme with calibrated magnitude bands, a 1-in-6 return interval, an enabled-pack gate and a seeded annual draw.

## Design intent

`lat.md/events-markets.md#Events` expects calibrated return intervals, impact bands and opt-in extreme packs; `lat.md/validity.md#Calibration and performance` expects named band tests. The persona asks whether the seeded regime draws the dome at the stated annual probability.

## What works

- `CALIBRATED_EXTREMES` defines `heat_dome` with `trigger: 'above 35 C for at least 5 July days'`, `returnIntervalYears {min:6,max:6}`, bands `cornPollinationLossPerDay [0.05,0.1]` and `livestockHeatMortality [0.015,0.015]` (`calibrated-weather.ts#heat_dome:311-320`).
- `extremeAnnualProbability` returns `1/midpoint` = 1/6 ≈ 0.1667 (`:358-367`); `DEFAULT_ENABLED_EXTREME_PACK` includes every calibrated extreme including the dome (`:369-371`); `extremeEnabled` gates on pack membership (`:373-379`).
- `catalog/data/events/events.json` now has a `heat_dome` row with `trigger: 'temperature'`, `annual_probability: 0.1667`, `duration_ticks: 24` — consistent with the calibrated interval.
- The live event system resolves the pack from `state.climate?.enabledExtremePack ?? state.runConfig?.enabledExtremePack ?? DEFAULT_ENABLED_EXTREME_PACK` and uses `extremeAnnualProbability('heat_dome')` instead of the catalog `annual_probability` for the dome (`events.ts:242-253`). `heatDomeArmedForYear` draws `uniform(seed,'events',yearIndex,'heat-dome-arm',0) < 1/6` (`:183-193`).

## What is broken / missing for an AI agent

- The draw is independent of `shockFrequencyMultiplier` (which applies only to non-dome events, `events.ts:239-253`), so the shipped `heat_dome_response` driver does not actually raise dome incidence (stage 7).
- Pack selection is not exposed as a CLI/run-config flag in the documented surface; it is available only via `runConfig.enabledExtremePack`/`climate.enabledExtremePack` state seams (`events.ts:242-245`; `createClimateSystem` options at `weather.ts:944-965`). An agent cannot opt the dome on/off through a tool.
- The dome's calibrated band is reachable only via a read tool (stage 4); no seeded test asserts a pack-enabled run rolls the dome at the published interval (the unit test band-checks other extremes).

## How to fix

Expose `enabledExtremePack` as a documented run-config/CLI selection and apply `shockFrequencyMultiplier` (or a dedicated dome-frequency knob) to `heatDomeArmedForYear`. Add a seeded test that a pack-enabled run rolls `heat_dome` at 1-in-6 and a disabled run never does, and band-assert the `heat_dome` entry explicitly.

Citations: [[lat.md/events-markets#Events]], [[lat.md/validity#Calibration and performance]], [[lat.md/runner-scripts#Scenario families]].
