# Cold-start machinery — agent-readiness audit

Lens: cold-weather machinery failure; keeping summer-fuelled diesel equipment usable through
freezing months. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Freezing weather really raises breakdown risk and wear and
really pauses work at a dry tank, but the cold rule only applies to machines that have a fuel
tank, there is no warming action, and no paired cold-readiness lens exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Machinery status exposes condition, fuel and service state. |
| 2 | Freezing detection | [02-freezing-detection.md](02-freezing-detection.md) | `isFreezingSeason` is day- and temperature-based and shared. |
| 3 | Cold-start risk | [03-cold-start-risk.md](03-cold-start-risk.md) | `COLD_START_UPSET_PCT` 0.25 unless winter diesel. |
| 4 | Breakdown hazard | [04-breakdown-hazard.md](04-breakdown-hazard.md) | Cold risk feeds the shared breakdown probability. |
| 5 | Wear | [05-wear.md](05-wear.md) | `COLD_WEAR_MULTIPLIER` 4 vs a 0.5 baseline (an 8× ratio). |
| 6 | Mitigation | [06-mitigation.md](06-mitigation.md) | Winter diesel and lay-up exist; no warm-up action. |
| 7 | Profit | [07-profit.md](07-profit.md) | No cold-readiness lens; 1-day condition proxy. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
