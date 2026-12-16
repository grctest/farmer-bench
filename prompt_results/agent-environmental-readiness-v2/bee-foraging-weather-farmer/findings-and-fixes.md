# Findings and fixes - bee foraging weather

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. `pollinationForageWeather` is a dead helper still presented as an authority

- Evidence: grep shows no production caller; the live path is
  `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
  using `bees.ts#forageWeatherFactor`. The prompt's caveat records it.
- Impact: docs/reads can point an agent at a function that never runs, so a "pollination weather" claim may be unbacked.
- Fix: delete it, or make it a thin delegate to `canonicalPollinationFactor`, and update the apiary docs.

### M2. Two forage-weather curves with different shapes

- Evidence: `apiary-quality.ts#forageIndex` (bands, rain to 0 at 5 mm, wind -0.12/m/s) versus
  `bees.ts#forageWeatherFactor` (mean temperature 0.25-1, rain -0.75 at 20 mm, wind -0.6 over 3-12 m/s). Both run in the same season (colony and pollination).
- Impact: the same weather day gets different penalties in honey gain and pollination.
- Fix: keep one forage-weather authority (forageIndex is richer) and have pollination pass its bloom factor; or document the intended difference (colony flight vs field service).

### M3. Honey grade is not weather-driven

- Evidence: `honeyGrade` reads moisture, purity, crystallisation, residue and smoke taint; nothing from the season's forage weather.
- Impact: a wet, poor season changes quantity but not grade, so the "grade" leg of the persona is insensitive to the lens.
- Fix: derive lot moisture from storage conditions (which can depend on weather) or document the exclusion.

## Low

### L1. Per-colony nectar flow is not published before harvest

- Fix: include the day's nectar flow and cumulative honey kg in `get_apiary_quality`.

### L2. `forageWeatherFactor` defaults to 25 C when temperature is missing

- Evidence: `tMin = weather.tMinC ?? 25`.
- Fix: require temperature for object inputs, or default to a neutral 20 C with a flag.

## Checked and working

- `forageIndex` is consulted by the daily colony simulation and the pollination path.
- Temperature bands are ordered and calibrated (12/18-32/35 C) with validators.
- Rain above 5 mm grounds foragers while blooming; wind and frost suppress.
- Honey harvest, grading, buyer gates and settlement are real tools, and extraction labour is state-priced.
- A bloom calendar and placement stress are live.
