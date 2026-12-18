# Ambient-humidity aeration — agent-readiness audit (re-audit)

Lens: weather-driven aeration moisture; using ambient temperature and humidity to move grain
toward equilibrium without wasting dryer fuel or causing heat damage. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider).

This is a **static re-audit after remediation**: docs, `src/` and the previous report were read;
no test, check chain or 365-day season simulation was run. No runtime probe is claimed.

**Verdict: READY-WITH-GAPS.** The aeration loop is live and weather-derived: daily RH comes from
the seeded weather day, EMC is computed from that air, the fan really posts cash, and the lot's
moisture/grade/value move. But two High issues remain: the dryer has no setpoint writer, so a
dry-bean batch is silently heat-docked at the 60 C fallback against its 35 C ceiling; and
aeration persists ambient air into `grainTemperatureC`/`grainHumidityPct`, the fields the
bin-temperature risk authority and sale-grade gate read. The engine aeration boundary also
still trusts caller air, rewetting is still unguarded, and the paired aeration lens is still a
hand-authored lot-value proxy.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Storage reads expose moisture/risk, but not aeration state; aeration air is mislabelled as grain temperature. |
| 2 | Weather humidity | [02-weather-humidity.md](02-weather-humidity.md) | RH is a real function of the seeded day; `get_storage_status` still bypasses the regime-aware resolver. |
| 3 | Equilibrium | [03-equilibrium.md](03-equilibrium.md) | EMC and exponential approach are live; one crop-blind formula and unguarded wetting. |
| 4 | Drying | [04-drying.md](04-drying.md) | Dryer batches burn calibrated fuel and move moisture; no setpoint action, two capacity authorities. |
| 5 | Heat damage | [05-heat-damage.md](05-heat-damage.md) | Generic 60 C heat path is unreachable; dry beans are damageable at the fallback with no remedy. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Moisture and grade reach outlets; aeration uses a second grade path and ambient-air temperature. |
| 7 | Profit | [07-profit.md](07-profit.md) | Aeration lens now exists, but it never runs aeration; the payoff is unproven. |

See [findings-and-fixes.md](findings-and-fixes.md) for dispositions and severity-ranked open findings.

## Previous-finding disposition (summary)

- Canonical `AHA-01`..`AHA-07`: six still present, one partially resolved (`AHA-03`).
- Previous report `F1`..`F5`: `F1`-`F4` still present; `F5`'s specific "no paired lens" claim is
  resolved (a named lens now exists), but the lens is a lot-value proxy (`AHA-03`).
- The prompt's post-remediation claims: `MAX_DRYING_AIR_TEMP_C` and `dailyWeather` exist;
  weather-derived equilibrium, fan cost and grade mutation are live. "Evening moisture hint
  resolved" is only partially verifiable: an evening drying hint exists at `prompt.ts:639-642`
  and a non-evening moisture advisory at `:659`, but there is no aeration-specific evening hint.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none in this re-audit; static only**);
**historical** = CHANGELOG/lat.md past change.
