# Owned sensor noise farmer — audit index

**Verdict: MOSTLY FUNCTIONAL — purchase, ownership, scouting fidelity, advice fidelity, irrigation advice and NAV scoring are live; the public forecast function itself does not consume sensors.**

Lens: buying a sensor tightens live noise and dependent advice, and the capital is scored. Persona: an AI agent playing a fixed-seed (`--seed 1`) season, buying a sensor, driving an irrigation decision from the advice, comparing with/without purchase and inspecting the NAV sensor line. **Method: source-verified only** — no runtime probe was run (`bun` unavailable); no A/B run was executed.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Sensor list exposed; multiplier missing |
| 2 Purchase | [02-purchase.md](02-purchase.md) | Real cash + hours debit |
| 3 Ownership state | [03-ownership-state.md](03-ownership-state.md) | Dual write, persistent |
| 4 Noise tightening | [04-noise-tightening.md](04-noise-tightening.md) | Live in scouting/advice |
| 5 Advice fidelity | [05-advice-fidelity.md](05-advice-fidelity.md) | Irrigation advice changes |
| 6 Forecast confidence | [06-forecast-confidence.md](06-forecast-confidence.md) | **Only via paid advice wrapper** |
| 7 NAV scoring | [07-nav-scoring.md](07-nav-scoring.md) | Capital bucketed, no minting |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No A/B executed |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 0 High, 2 Medium, 1 Low |

**Design anchors read:** `README.md`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/land-water.md#Farm utilities`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/weather.md#Forecasts` (non-test docs only).

**Headline:** `buy_sensor` genuinely debits cash, persists the sensor into both the info economy and the sensing state, and the tightened multiplier reaches `scout_field_visit` and paid `get_advice`. `forecastWeatherWithConfidence` itself takes no sensor argument — bands narrow only when a paid weather read wraps the forecast through `publishedForecast`.
