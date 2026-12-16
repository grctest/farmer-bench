# Summer heat spike — agent-readiness audit

Lens: a seeded summer heat spike adds several degrees to daily maximum and minimum temperature
and reaches crops, livestock and worker safety. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider), restricted to summer
crops and livestock exposed to a seeded spike.

**Verdict: READY-WITH-GAPS.** The spike is drawn once and reaches flowering yield, livestock intake
and worker injury through the regime-aware weather path; but the probability is regime-blind, the
published band duplicates constants as literals, `heatInjuryFactor` is uncapped and humidity-blind,
and no `heat_safety` alert is emitted.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Band is published; duplicated literals. |
| 2 | Trigger | [02-trigger.md](02-trigger.md) | 5% Bernoulli in June-Aug, +5..9 °C max, 40% to min. |
| 3 | Crop reach | [03-crop-reach.md](03-crop-reach.md) | Flowering heat loss reads the uplifted tMax. |
| 4 | Animal and worker reach | [04-animal-and-worker-reach.md](04-animal-and-worker-reach.md) | Heat intake and injury factor consume it. |
| 5 | Profit | [05-profit.md](05-profit.md) | No paired spike/no-spike lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
