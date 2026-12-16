# Owned-sensor-noise farmer — agent-readiness audit

Lens: buying a sensor tightens live noise and the advice that depends on it, and the capital is scored. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** `buy_sensor` really debits cash, persists the device in two stores, and the sensor multiplier reaches irrigation advice, weather-forecast bands and paid advice. NAV carries the sensor capital while it is in lifetime. The gaps are split sensor stores with no mirrored invariant, an abrupt full write-off at expiry with a stale ledger asset, and no sensor noise line in the main observation.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Catalog and `buy_sensor` are visible; the active sensor noise factor is not in the observation. |
| 2 | Purchase | [02-purchase.md](02-purchase.md) | Real cash debit to `equipment`, owner hours charged, 40-unit cap. |
| 3 | Ownership state | [03-ownership-state.md](03-ownership-state.md) | Written to `infoNetwork.sensors` and `state.sensors`; only the mirror is invariant-checked. |
| 4 | Noise tightening | [04-noise-tightening.md](04-noise-tightening.md) | `sensorNoiseMultiplier` multiplies active catalog multipliers with a 0.15 floor. |
| 5 | Advice fidelity | [05-advice-fidelity.md](05-advice-fidelity.md) | `sensorIrrigationAdvice` reads the mirror and changes the advised mm. |
| 6 | Forecast confidence | [06-forecast-confidence.md](06-forecast-confidence.md) | `forecastWeatherWithConfidence` has no sensor input; callers tighten the bands. |
| 7 | NAV scoring | [07-nav-scoring.md](07-nav-scoring.md) | `sensorCapitalCents` buckets active in-lifetime cost into NAV. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No committed A/B artifact prices sensors; deterministic math is reproducible. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
