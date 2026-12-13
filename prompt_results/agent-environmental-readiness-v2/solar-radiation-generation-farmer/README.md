# Solar-radiation generation farmer - audit index

Lens: sunlight-driven energy - daily solar radiation and its forecast turned into settled electricity revenue over a 365-day season.

Prompt: `prompts/environmental-prompts/42-solar-radiation-generation-farmer.md`
Target: `prompt_results/agent-environmental-readiness-v2/solar-radiation-generation-farmer/`

## Overall verdict

**Partly live: radiation reaches settlement, but the accounting around it is broken.** Solar `solarMj` is a real daily series anchored to the Ames climate (`AMES_ANCHOR`), forecast with a confidence band, converted to metered kWh from installed capacity and performance ratio, and settled into cash at the engine tariff. Three defects dominate: settlement has no day gate and always sums the full 365-day season (a day-1 call collects the year with hindsight and locks the site), payback is computed from flat published economics rather than metered output, and the persona counterfactual is a power-availability proxy plus a static electricity lot - not a solar or energy-revenue comparison.

## Severity counts

Critical 0 - High 3 - Medium 5 - Low 3 (11 findings, see [findings-and-fixes.md](findings-and-fixes.md)).

## Evidence classes

- **source-verified**: read directly in `src/` or a committed artifact; exact file/symbol cited.
- **not re-probed**: runtime behavior not observed. No app run, dispatcher probe, test suite or model provider was used in this audit.

## Index

- [1-orientation.md](1-orientation.md) - can the agent see capacity, contract terms and today's solar?
- [2-radiation-signal.md](2-radiation-signal.md) - daily solar series and forecast confidence.
- [3-calibration.md](3-calibration.md) - is solar tied to the Ames anchor?
- [4-conversion.md](4-conversion.md) - field-to-energy conversion and metering profile.
- [5-settlement.md](5-settlement.md) - settlement, floor, export meter and once keys.
- [6-payback.md](6-payback.md) - does the capital pay back over a season?
- [7-profit.md](7-profit.md) - is there a fixed-seed 365-day solar/energy profit comparison?
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact fixes.
- [verification.md](verification.md) - method, what passed, what was not re-probed.

## Resolved since the matching audit (re-verified in source)

- Weather seed is published for settlement: `energyWeatherSeedForState` prefers `runConfig.weatherSeed` (`src/farmbench/engine/diversified-enterprises.ts:133-142`).
- Solar fallback is Ames-anchored: `fallbackClearSkySolarMj` (`src/farmbench/engine/diversified-enterprises.ts:720-735`).
- Conversion and settlement are real state changes with ledger postings (`src/farmbench/engine/diversified-enterprises.ts:638-796,855-1025`).
- `acres` is a declared conversion argument in the hand-written schema (`src/farmbench/tools/registry/diversification.ts:201-231`).

## Still open

- [SR-01] Settlement has no day gate: full-year sum on any call, once per year, no proration by install day.
- [SR-02] `energyPaybackYears` ignores metered kWh, condition and tariffs.
- [SR-03] No 365-day solar/energy profit comparison; the persona lens is a power-availability proxy.
