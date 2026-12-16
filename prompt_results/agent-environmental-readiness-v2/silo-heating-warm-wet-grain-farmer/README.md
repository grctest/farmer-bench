# Silo heating warm wet grain — agent-readiness audit

Lens: warm wet grain self-heats in bins, with a lower threshold for oilseed and a nightly bushel
loss rather than a notice. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider), restricted to grain and oilseed lots in bins.

**Verdict: READY-WITH-GAPS.** The heating predicate and the one-night bushel loss are live and
shared; the `silo_heating` event is only a proposal, and the Night predicate still assumes 25 °C
for lots without a recorded grain temperature.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Storage readout exposes moisture, temp, hours, risk. |
| 2 | Threshold | [02-threshold.md](02-threshold.md) | Grain gate plus a lower oilseed gate. |
| 3 | Night loss | [03-night-loss.md](03-night-loss.md) | 0.2%/night shrink hits quantity and value. |
| 4 | Mitigation | [04-mitigation.md](04-mitigation.md) | Aeration/drying lower moisture and clear the clock. |
| 5 | Profit | [05-profit.md](05-profit.md) | No paired aeration lens; 25 °C fallback. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
