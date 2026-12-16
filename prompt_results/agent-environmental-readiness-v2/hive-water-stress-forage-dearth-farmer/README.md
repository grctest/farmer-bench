# Hive water stress forage dearth — agent-readiness audit

Lens: a colony's daily water draw and a drought-driven nectar dearth jointly cut honey gain and
colony health. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider), restricted to an apiary under hot dry conditions.

**Verdict: READY-WITH-GAPS.** Water is a live consumed resource with stress effects, a priced
idempotent refill and an observation helper; but the draw is flat (no heat, drought or colony
size) and an over-requested refill pays for litres the tank cannot hold.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Water reserve, dearth floor and action are readable. |
| 2 | Draw | [02-draw.md](02-draw.md) | 1 L/tick debited in the colony tick. |
| 3 | Stress | [03-stress.md](03-stress.md) | Empty reserve halves nectar and costs health. |
| 4 | Refill | [04-refill.md](04-refill.md) | Costed, idempotent; capacity not prorated. |
| 5 | Profit | [05-profit.md](05-profit.md) | No paired watered/thirsty lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
