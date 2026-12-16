# Solar-radiation generation — agent-readiness audit

Lens: sunlight-driven energy; daily solar radiation and its forecast should become settled
electricity revenue on a converted field. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Radiation is generated, forecast and actually settles revenue,
but payback math ignores metered output and settlement can be triggered mid-season for a
full-year season total.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Enterprise status shows sites, capacity, condition; weather view shows solarMj. |
| 2 | Radiation signal | [02-radiation-signal.md](02-radiation-signal.md) | `dailyWeather` produces seeded solarMj; forecast bands publish solarMj. |
| 3 | Calibration | [03-calibration.md](03-calibration.md) | AMES_ANCHOR 15.3 MJ/m²/day; fallback is anchor-normalized, not arbitrary. |
| 4 | Conversion | [04-conversion.md](04-conversion.md) | `convertFieldToEnergy` is a real capital + structure + site mutation. |
| 5 | Settlement | [05-settlement.md](05-settlement.md) | `settleEnergyContracts` meters kWh from season solarMj; contracted floor. |
| 6 | Payback | [06-payback.md](06-payback.md) | `energyPaybackYears` uses flat economics, not metered generation. |
| 7 | Profit | [07-profit.md](07-profit.md) | No solar profit lens; 1-day availability proxy only. |

See [findings-and-fixes.md](findings-and-fixes.md) for severities and exact fixes.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
