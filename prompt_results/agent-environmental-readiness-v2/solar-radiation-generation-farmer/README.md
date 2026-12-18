# Solar-radiation generation — agent-readiness audit (re-audit)

Lens: sunlight-driven energy; daily solar radiation and its forecast should become settled
electricity revenue on a converted field. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: NEEDS-WORK.** Radiation is generated, forecast and actually settles revenue, and
the day-1 settlement exploit is closed, but the solar enterprise is economically unviable in
the scored 365-day horizon (one-season NAV delta −330,000c/acre), a site installed mid-season
still collects a full year, and the payback and counterfactual surfaces remain proxies rather
than radiation evidence.

This is a static re-audit after remediation: **no tests, check chain or 365-day simulation were
run**. Every claim is read from the current `src/`, `lat.md` docs or committed artifacts.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Enterprise status shows sites, capacity, condition, today's solar, floor/export shares and due day; contract terms are flat and per-site payback is absent. |
| 2 | Radiation signal | [02-radiation-signal.md](02-radiation-signal.md) | `dailyWeather` produces seeded solarMj; forecast bands publish solarMj but borrow temperature error and ignore the regime. |
| 3 | Calibration | [03-calibration.md](03-calibration.md) | AMES_ANCHOR 15.3 MJ/m²/day anchors live weather and the fallback; no solar calibration band or monthly normals. |
| 4 | Conversion | [04-conversion.md](04-conversion.md) | `convertFieldToEnergy` is a real capital + structure + site mutation; staged acres is a dead end and the structure is booked at 60% of cost. |
| 5 | Settlement | [05-settlement.md](05-settlement.md) | `settleEnergyContracts` is day-gated and meters kWh from season solarMj; it still pays a full year to a late install and a floor at zero output. |
| 6 | Payback | [06-payback.md](06-payback.md) | `energyPaybackYears` now supports metered output, but no caller passes a site and the one-season horizon cannot pay back. |
| 7 | Profit | [07-profit.md](07-profit.md) | The solar lens is a 1-day power-availability proxy; the floor and the resale haircut compress the radiation signal. |

See [findings-and-fixes.md](findings-and-fixes.md) for severities, statuses and exact fixes.

## Previous findings at a glance

| Old | Status |
|---|---|
| F1 full-year settlement on any day | Partially resolved (day gate added; operating-window part open) |
| F2 payback ignores metered output | Partially resolved (engine only, no caller) |
| F3 no solar counterfactual lens | Partially resolved (nominal proxy lens only) |
| F4 contracted floor | Still present |
| F5 provisional energy constants | Still present |
| F6 solar forecast band | Still present |

Open count: 0 Critical, 2 High, 7 Medium, 9 Low.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no runtime probe was run in this re-audit);
**historical** = CHANGELOG/lat.md past change.
